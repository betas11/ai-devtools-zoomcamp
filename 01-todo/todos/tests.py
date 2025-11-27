from django.test import TestCase
from django.urls import reverse
from .models import Todo
from datetime import date

class TodoTests(TestCase):

    def setUp(self):
        # Create a sample todo to use in tests
        self.todo = Todo.objects.create(
            title="Test Task",
            description="Test Description",
            due_date=date(2025, 1, 1)
        )

    # 1. Test Model Logic
    def test_todo_creation(self):
        self.assertEqual(self.todo.title, "Test Task")
        self.assertFalse(self.todo.is_resolved)  # Should be False by default
        self.assertEqual(Todo.objects.count(), 1)

    # 2. Test List View
    def test_todo_list_view(self):
        response = self.client.get(reverse('todo_list'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Test Task")
        self.assertTemplateUsed(response, 'home.html')

    # 3. Test Create View
    def test_todo_create_view(self):
        response = self.client.post(reverse('todo_create'), {
            'title': 'New Task',
            'description': 'New Description',
            'due_date': '2025-12-31',
            'is_resolved': False
        })
        # Should redirect after successful creation
        self.assertEqual(response.status_code, 302) 
        self.assertEqual(Todo.objects.count(), 2)
        
        # Verify the new object exists
        new_todo = Todo.objects.get(title='New Task')
        self.assertEqual(new_todo.description, 'New Description')

    # 4. Test Update View (Marking as resolved)
    def test_todo_update_view(self):
        response = self.client.post(reverse('todo_update', args=[self.todo.pk]), {
            'title': 'Updated Title',
            'description': 'Updated Description',
            'due_date': '2025-01-01',
            'is_resolved': True # Mark as resolved
        })
        self.assertEqual(response.status_code, 302)
        
        # Reload from DB to check changes
        self.todo.refresh_from_db()
        self.assertEqual(self.todo.title, 'Updated Title')
        self.assertTrue(self.todo.is_resolved)

    # 5. Test Delete View
    def test_todo_delete_view(self):
        response = self.client.post(reverse('todo_delete', args=[self.todo.pk]))
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Todo.objects.count(), 0)