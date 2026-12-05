from django.db import migrations

# from Event.tsx
CATEGORY_NAMES = [
    "Social Events",
    "Academic",
    "Free Food",
    "Arts & Culture",
    "Sports & Fitness",
    "Career",
    "Housing & Sales",
    "Other",
]

def seed_categories(apps, schema_editor):
    Category = apps.get_model("hoagiecalendar", "Category")
    categories = Category.objects.using(schema_editor.connection.alias)
    # name is not unique, so check first instead of using get_or_create
    for name in CATEGORY_NAMES:
        if not categories.filter(name=name).exists():
            categories.create(name=name)


class Migration(migrations.Migration):
    dependencies = [
        ("hoagiecalendar", "0004_event_saved_by"),
    ]

    # reversing keeps the rows: events may already be tagged with them
    operations = [migrations.RunPython(seed_categories, migrations.RunPython.noop)]