import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, vi } from 'vitest';
import { App } from './App';

const incidents = [
  {
    id: 'one',
    title: 'Checkout latency',
    description: 'Payment requests are slow',
    severity: 'high',
    priority: 'P1',
    category: 'payments',
    status: 'open',
    createdAt: '2026-12-13T10:00:00.000Z',
    updatedAt: '2026-12-13T10:00:00.000Z',
  },
  {
    id: 'two',
    title: 'Queue warning',
    description: 'Background queue is near capacity',
    severity: 'medium',
    priority: 'P2',
    category: 'infrastructure',
    status: 'in-progress',
    createdAt: '2026-12-13T09:00:00.000Z',
    updatedAt: '2026-12-13T09:00:00.000Z',
  },
  {
    id: 'three',
    title: 'Search recovered',
    description: 'Search is back to normal',
    severity: 'low',
    priority: 'P4',
    category: 'search',
    status: 'resolved',
    createdAt: '2026-12-13T08:00:00.000Z',
    updatedAt: '2026-12-13T08:00:00.000Z',
  },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('renders the application heading', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([])));
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Incident tracker' })).toBeInTheDocument();
  });

  it('shows global status counts and incident badges', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(incidents)));
    render(<App />);

    expect(await screen.findByText('Checkout latency')).toBeInTheDocument();
    expect(screen.getByText('Total incidents')).toBeInTheDocument();
    expect(screen.getByText('Open')).toBeInTheDocument();
    expect(screen.getByText('In-progress incidents')).toBeInTheDocument();
    expect(screen.getByText('Resolved incidents')).toBeInTheDocument();
    const incidentRow = screen.getByRole('row', { name: /checkout latency/i });
    expect(within(incidentRow).getByText('P1')).toBeInTheDocument();
    expect(within(incidentRow).getByText('high')).toBeInTheDocument();
  });

  it('filters visible incidents by search, status, severity, and priority', async () => {
    const user = userEvent.setup();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(incidents)));
    render(<App />);
    await screen.findByText('Checkout latency');

    await user.type(screen.getByRole('searchbox', { name: /search incidents/i }), 'checkout');
    expect(screen.getByText('Checkout latency')).toBeInTheDocument();
    expect(screen.queryByText('Queue warning')).not.toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: /search incidents/i }));
    await user.selectOptions(screen.getByLabelText('Status'), 'in-progress');
    expect(screen.getByText('Queue warning')).toBeInTheDocument();
    expect(screen.queryByText('Checkout latency')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'all');
    await user.selectOptions(screen.getByLabelText('Severity'), 'low');
    expect(screen.getByText('Search recovered')).toBeInTheDocument();
    expect(screen.queryByText('Queue warning')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Severity'), 'all');
    await user.selectOptions(screen.getByLabelText('Priority'), 'P1');
    expect(screen.getByText('Checkout latency')).toBeInTheDocument();
    expect(screen.queryByText('Search recovered')).not.toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('creates an incident from the dashboard form', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(
        jsonResponse({ ...incidents[0], id: 'created', title: 'New outage' }, 201),
      );
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await screen.findByText(/no incidents/i);

    await user.click(screen.getByRole('button', { name: /new incident/i }));
    await user.type(screen.getByLabelText('Title'), 'New outage');
    await user.type(screen.getByLabelText('Description'), 'API is unavailable');
    await user.selectOptions(screen.getByLabelText('Incident severity'), 'high');
    await user.selectOptions(screen.getByLabelText('Incident priority'), 'P1');
    await user.click(screen.getByRole('button', { name: /create incident/i }));

    expect(await screen.findByText('New outage')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents',
      expect.objectContaining({ method: 'POST' }),
    );
  }, 15_000);

  it('views, edits, and deletes an incident', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([incidents[0]]))
      .mockResolvedValueOnce(jsonResponse(incidents[0]))
      .mockResolvedValueOnce(jsonResponse({ ...incidents[0], title: 'Updated checkout latency' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await screen.findByText('Checkout latency');
    const row = screen.getByRole('row', { name: /checkout latency/i });

    await user.click(within(row).getByRole('button', { name: /view/i }));
    expect(await screen.findByText('Payment requests are slow')).toBeInTheDocument();
    await user.click(within(row).getByRole('button', { name: /edit/i }));
    const titleInput = screen.getByLabelText('Title');
    await user.clear(titleInput);
    await user.type(titleInput, 'Updated checkout latency');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText('Updated checkout latency')).toBeInTheDocument();

    const updatedRow = screen.getByRole('row', { name: /updated checkout latency/i });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(within(updatedRow).getByRole('button', { name: /delete/i }));
    await waitFor(() =>
      expect(screen.queryByText('Updated checkout latency')).not.toBeInTheDocument(),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/one',
      expect.objectContaining({ method: 'PATCH' }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/incidents/one',
      expect.objectContaining({ method: 'DELETE' }),
    );
  }, 15_000);

  it('shows loading, empty, and API error states', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse({ title: 'Service unavailable' }, 503));
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);

    expect(screen.getByText(/loading incidents/i)).toBeInTheDocument();
    expect(await screen.findByText(/no incidents/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to load incidents/i);
  });

  it('handles non-JSON API errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('unavailable', { status: 503 })));
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to load incidents/i);
  });

  it('opens details from the incident title, closes dialogs, and edits from details', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([incidents[0]]))
      .mockImplementation(() => Promise.resolve(jsonResponse(incidents[0])));
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await screen.findByText('Checkout latency');

    fireEvent.click(screen.getByRole('button', { name: 'Checkout latency' }));
    expect(await screen.findByText('Payment requests are slow')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close details' }));

    fireEvent.click(screen.getByRole('button', { name: /view checkout latency/i }));
    expect(await screen.findByRole('heading', { name: 'Checkout latency' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    fireEvent.click(screen.getByRole('button', { name: /view checkout latency/i }));
    await screen.findByText('Payment requests are slow');
    fireEvent.click(screen.getByRole('button', { name: /edit incident/i }));
    expect(screen.getByRole('dialog', { name: 'Edit incident' })).toBeInTheDocument();
  });

  it('closes and cancels the form and accepts category and status changes', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse([incidents[0]])));
    render(<App />);
    await screen.findByText('Checkout latency');
    fireEvent.click(screen.getByRole('button', { name: /new incident/i }));
    const formDialog = screen.getByRole('dialog', { name: 'Create incident' });
    fireEvent.change(within(formDialog).getByLabelText('Category'), {
      target: { value: 'payments' },
    });
    fireEvent.change(within(formDialog).getByLabelText('Status'), {
      target: { value: 'resolved' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Close form' }));

    fireEvent.click(screen.getByRole('button', { name: /edit checkout latency/i }));
    const editDialog = screen.getByRole('dialog', { name: 'Edit incident' });
    expect(within(editDialog).getByLabelText('Category')).toHaveValue('payments');
    expect(within(editDialog).getByLabelText('Status')).toHaveValue('open');
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows create and delete errors and respects delete cancellation', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse({ detail: 'Invalid input' }, 400))
      .mockResolvedValueOnce(jsonResponse([incidents[0]]))
      .mockResolvedValueOnce(jsonResponse({ detail: 'Storage unavailable' }, 503));
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    await screen.findByText(/no incidents/i);

    fireEvent.click(screen.getByRole('button', { name: /new incident/i }));
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Bad incident' } });
    fireEvent.click(screen.getByRole('button', { name: /create incident/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to save/i);

    fireEvent.click(screen.getByRole('button', { name: 'Close form' }));
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    const row = await screen.findByRole('row', { name: /checkout latency/i });
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true).mockReturnValueOnce(false);
    fireEvent.click(within(row).getByRole('button', { name: /delete/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to delete/i);
    fireEvent.click(within(row).getByRole('button', { name: /delete/i }));
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(screen.getByText('Checkout latency')).toBeInTheDocument();
  });
});
