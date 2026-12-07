import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App';
import { fetchData } from './api';

jest.mock('./api', () => ({
  fetchData: jest.fn(),
  createItem: jest.fn(),
  updateItem: jest.fn(),
  deleteItem: jest.fn(),
}));

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  localStorage.clear();
  fetchData.mockResolvedValue([]);
});

test('loads workouts and navigates to profile and back with React Router', async () => {
  fetchData.mockResolvedValue([{ _id: '1', name: 'Squat', date: '2026-01-01', equipment: 'Barbell' }]);
  render(<App />);
  expect(await screen.findByText('Squat')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link'));
  expect(screen.getByRole('heading', { name: 'Your Profile' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Back to Workouts' }));
  expect(await screen.findByText('Squat')).toBeInTheDocument();
});

test('direct profile route loads and preserves editable profile data', async () => {
  window.history.replaceState({}, '', '/profile');
  localStorage.setItem('userProfile', JSON.stringify({ name: 'Existing', gender: '', height: '', weight: '', bicepSize: '', chestSize: '', waistSize: '' }));
  const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
  render(<App />);
  expect(await screen.findByDisplayValue('Existing')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Updated' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Profile' }));
  await waitFor(() => expect(JSON.parse(localStorage.getItem('userProfile')).name).toBe('Updated'));
  alertSpy.mockRestore();
});
