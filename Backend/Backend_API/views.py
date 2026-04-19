from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from .models import Message, MediaFile
from .serializers import MessageSerializer, MediaFileSerializer
from .cognito_auth import CognitoAuthentication

class IsCognitoAuthenticated(IsAuthenticated):
    # Wymaga pseudo użytkownika z naszej klasy z ustawionym sub
    def has_permission(self, request, view):
        return bool(request.user and getattr(request.user, 'is_authenticated', False) and getattr(request.user, 'sub', None))
class MessageListCreateAPIView(APIView):
    authentication_classes = [CognitoAuthentication]
    permission_classes = [IsCognitoAuthenticated]
    def get(self, request):
        messages = Message.objects.all().order_by('-created_at')
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)
    def post(self, request):
        serializer = MessageSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(author_sub=request.user.sub)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class MediaListCreateAPIView(APIView):
    authentication_classes = [CognitoAuthentication]
    permission_classes = [IsCognitoAuthenticated]
    def get(self, request):
        media_files = MediaFile.objects.all().order_by('-created_at')
        serializer = MediaFileSerializer(media_files, many=True)
        return Response(serializer.data)
    def post(self, request):
        serializer = MediaFileSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(author_sub=request.user.sub)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
