from django import forms
from .models import Todo

class TodoForm(forms.ModelForm):
    class Meta:
        model = Todo
        fields = ['title', 'description', 'due_date', 'is_resolved']
        # This widget makes the due_date field show a calendar picker
        widgets = {
            'due_date': forms.DateInput(attrs={'type': 'date'}),
        }