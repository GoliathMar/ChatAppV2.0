from rest_framework import serializers
from .models import Message, MediaFile
import boto3
import os
from botocore.config import Config

class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = ['id', 'author_sub', 'content', 'created_at']
        read_only_fields = ['id', 'author_sub', 'created_at']

class MediaFileSerializer(serializers.ModelSerializer):
    presigned_url = serializers.SerializerMethodField()
    filename = serializers.SerializerMethodField()

    class Meta:
        model = MediaFile
        fields = ['id', 'author_sub', 'file', 'created_at', 'presigned_url', 'filename']
        read_only_fields = ['id', 'author_sub', 'created_at', 'presigned_url', 'filename']

    def get_presigned_url(self, obj):
        if obj.file:
            # Generate a presigned URL using boto3 directly since django-storages S3Boto3Storage URL might not be presigned cleanly or expired
            s3_client = boto3.client(
                's3', 
                region_name=os.getenv('AWS_REGION', 'us-east-1'), 
                config=Config(signature_version='s3v4')
            )
            bucket_name = os.getenv('S3_BUCKET_NAME')
            if not bucket_name:
                return None
            
            try:
                url = s3_client.generate_presigned_url(
                    ClientMethod='get_object',
                    Params={
                        'Bucket': bucket_name,
                        'Key': obj.file.name
                    },
                    ExpiresIn=3600 # 1 hour
                )
                return url
            except Exception:
                return None
        return None

    def get_filename(self, obj):
        if obj.file:
            return obj.file.name.split('/')[-1]
        return None
