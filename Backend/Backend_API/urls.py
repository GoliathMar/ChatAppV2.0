from django.urls import path
from .views import MessageListCreateAPIView, MediaListCreateAPIView

urlpatterns = [
    path('messages/', MessageListCreateAPIView.as_view(), name='messages-list-create'),
    path('media/', MediaListCreateAPIView.as_view(), name='media-list-create'),
]
