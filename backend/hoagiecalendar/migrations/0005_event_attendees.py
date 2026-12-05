from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

	dependencies = [
		("hoagiecalendar", "0004_event_saved_by"),
	]

	operations = [
		migrations.AddField(
			model_name="event",
			name="attendees",
			field=models.ManyToManyField(blank=True, related_name="events_attending", to=settings.AUTH_USER_MODEL),
		),
	]
