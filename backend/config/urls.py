"""
URL configuration for hoagiecalendar project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.urls import path

from hoagiecalendar.api.event_views import EventDetailView, EventSaveView, EventView
from hoagiecalendar.api.user_event_attending_view import UserEventAttendingView
from hoagiecalendar.api.user_events_view import UserEventsView, UserSavedEventsView

urlpatterns = [
	path("admin/", admin.site.urls),
	path("event/", EventView.as_view(), name="event"),
	path("event/<int:event_id>/", EventDetailView.as_view(), name="event-detail"),
	path("event/<int:event_id>/save/", EventSaveView.as_view(), name="event-save"),
	path("user/events/", UserEventsView.as_view(), name="user-events"),
	path("user/events/created", UserEventsView.as_view(), name="user-events-created"),
	path("user/events/attending", UserEventAttendingView.as_view(), name="user-events-attending"),
	path("user/saved/", UserSavedEventsView.as_view(), name="user-saved"),
]
