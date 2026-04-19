import uuid
from django.db import models
class Message(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author_sub = models.CharField(max_length=255, help_text="Cognito User Sub UUID")
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return f"{self.author_sub}: {self.content[:20]}"
class MediaFile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    author_sub = models.CharField(max_length=255, help_text="Cognito User Sub UUID")
    file = models.FileField(upload_to='media_uploads/')
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return f"File {self.id} by {self.author_sub}"
