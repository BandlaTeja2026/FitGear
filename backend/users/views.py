from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenRefreshSerializer
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from .models import User
from .serializers import RegisterSerializer, UserSerializer
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
class CookieLoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            response.set_cookie("fitgear_access", response.data["access"], httponly=True, samesite="None" if not settings.DEBUG else "Lax", secure=not settings.DEBUG, path="/")
            response.set_cookie("fitgear_refresh", response.data["refresh"], httponly=True, samesite="None" if not settings.DEBUG else "Lax", secure=not settings.DEBUG, path="/")
        return response
class CookieRefreshView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def post(self, request):
        serializer = TokenRefreshSerializer(data={"refresh": request.COOKIES.get("fitgear_refresh") or request.data.get("refresh")})
        serializer.is_valid(raise_exception=True)
        response = Response({"refreshed": True})
        response.set_cookie("fitgear_access", serializer.validated_data["access"], httponly=True, samesite="None" if not settings.DEBUG else "Lax", secure=not settings.DEBUG, path="/")
        return response
class MeView(APIView):
    def get(self, request): return Response(UserSerializer(request.user).data)
class LogoutView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def post(self, request):
        try:
            token = request.COOKIES.get("fitgear_refresh") or request.data.get("refresh", "")
            if token: RefreshToken(token).blacklist()
        except Exception: pass
        response = Response(status=status.HTTP_205_RESET_CONTENT)
        cookie_samesite = "None" if not settings.DEBUG else "Lax"
        response.delete_cookie("fitgear_access", path="/", samesite=cookie_samesite)
        response.delete_cookie("fitgear_refresh", path="/", samesite=cookie_samesite)
        return response

class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def post(self, request):
        email = str(request.data.get("email", "")).strip()
        user = User.objects.filter(email__iexact=email, is_active=True).first() if email else None
        result = {"detail": "If an account with that email exists, password reset instructions have been sent."}
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_url = f"{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}"
            send_mail(
                "Reset your FitGear password",
                f"Use this link to choose a new FitGear password:\n\n{reset_url}\n\nIf you did not request this, you can ignore this email.",
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=not settings.DEBUG,
            )
            # Local development uses Django's console email backend; this lets the
            # developer follow the link without configuring SMTP credentials.
            if settings.DEBUG:
                result["debug_reset_url"] = reset_url
        return Response(result)

class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    def post(self, request):
        try:
            user_id = force_str(urlsafe_base64_decode(request.data.get("uid", "")))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None
        token = request.data.get("token", "")
        password = request.data.get("password", "")
        if not user or not default_token_generator.check_token(user, token):
            return Response({"detail": "This password reset link is invalid or has expired."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            validate_password(password, user=user)
        except Exception as error:
            return Response({"password": list(error.messages)}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(password)
        user.save(update_fields=["password"])
        return Response({"detail": "Your password has been changed. You can now sign in."})
