import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const ANA = { id: 1, username: 'Ana', email: 'ana@test.ro' };
const DAN = { id: 2, username: 'Dan', email: 'dan@test.ro' };

const DATA = {
    '/User': [ANA, DAN],
    '/Friends': [DAN],
    '/Group': [{ id: 7, groupName: 'Munte', members: [ANA, DAN] }],
    '/Expense': [{
        id: 5, amount: 90, date: '2026-12-20T12:00:00Z', description: 'Benzină', payerId: 2, groupId: 7,
        shares: [{ userId: 1, amount: 45 }, { userId: 2, amount: 45 }],
    }],
    '/Debt': [{ id: 3, amount: 45, fromUserId: 1, toUserId: 2, expenseId: 5, description: 'Benzină', date: '2026-12-20T12:00:00Z' }],
    '/Debt/history': [],
    '/Debt/summary': { totalToReceive: 0, totalToPay: 45, balance: -45, people: [{ userId: 2, toReceive: 0, toPay: 45, balance: -45 }] },
};

let calls;

function mockApi(overrides = {}) {
    calls = [];
    global.fetch = jest.fn(async (url, options) => {
        const path = url.replace(/^.*\/api/, '');
        const method = options.method;
        calls.push({ method, path, headers: options.headers, body: options.body && JSON.parse(options.body) });
        const { status = 200, body = method === 'GET' ? DATA[path] : {} } = overrides[`${method} ${path}`] || {};
        return { ok: status < 400, status, json: async () => body };
    });
}

function open(path, session) {
    localStorage.clear();
    sessionStorage.clear();
    if (session) localStorage.setItem('splitmate_user', JSON.stringify(session));
    window.history.pushState({}, '', path);
    render(<App />);
}

const signedIn = { ...ANA, token: 'token-ana' };

test('masa de pe prima pagină recalculează nota', () => {
    open('/');
    const shareOf = (name) => screen.getByText(`${name} dă`).parentElement;
    expect(shareOf('Ana')).toHaveTextContent('53,00');
    expect(shareOf('Radu')).toHaveTextContent('49,00');

    // Ana renunță la papanași: Radu îi plătește singur.
    userEvent.click(screen.getByRole('button', { name: /^Papanași/ }));
    expect(shareOf('Ana')).toHaveTextContent('35,00');
    expect(shareOf('Radu')).toHaveTextContent('67,00');

    // Fără Mihai la bere, plătește tot Radu.
    userEvent.click(screen.getByRole('radio', { name: 'Mihai' }));
    userEvent.click(screen.getByRole('button', { name: /^Două beri/ }));
    expect(shareOf('Mihai')).toHaveTextContent('16,00');
    expect(shareOf('Radu')).toHaveTextContent('82,00');
});

test('fără sesiune, dashboardul trimite la login', () => {
    open('/dashboard');
    expect(screen.getByRole('heading', { name: 'Intră în cont' })).toBeInTheDocument();
});

test('o sesiune veche, fără token, cere un login nou', () => {
    open('/dashboard', ANA);
    expect(screen.getByRole('heading', { name: 'Intră în cont' })).toBeInTheDocument();
});

test('fără „ține-mă minte”, sesiunea nu rămâne în localStorage', async () => {
    mockApi({ 'POST /User/login': { body: signedIn } });
    open('/login');
    userEvent.type(screen.getByLabelText('Email'), 'ana@test.ro');
    userEvent.type(screen.getByLabelText('Parolă'), 'secret1');
    userEvent.click(screen.getByLabelText(/Ține-mă minte/));
    userEvent.click(screen.getByRole('button', { name: 'Intră în cont' }));

    expect(await screen.findByText('Benzină')).toBeInTheDocument();
    expect(localStorage.getItem('splitmate_user')).toBeNull();
    expect(JSON.parse(sessionStorage.getItem('splitmate_user')).token).toBe('token-ana');
    expect(calls.find((call) => call.path === '/Expense').headers.Authorization).toBe('Bearer token-ana');
});

test('sesiunea expirată duce la login, cu explicație', async () => {
    mockApi({ 'GET /Expense': { status: 401 } });
    open('/dashboard', signedIn);
    expect(await screen.findByText('Sesiunea a expirat. Intră din nou în cont.')).toBeInTheDocument();
    expect(localStorage.getItem('splitmate_user')).toBeNull();
});

test('dacă API-ul nu răspunde, apare eroarea cu buton de reîncercare', async () => {
    mockApi();
    global.fetch.mockRejectedValue(new TypeError('Failed to fetch'));
    open('/dashboard', signedIn);
    expect(await screen.findByRole('alert')).toHaveTextContent('Serverul nu răspunde');

    mockApi();
    userEvent.click(screen.getByRole('button', { name: 'Încearcă din nou' }));
    expect(await screen.findByText('Benzină')).toBeInTheDocument();
    expect(screen.queryByText(/Serverul nu răspunde/)).not.toBeInTheDocument();
});

test('o cheltuială de grup se trimite cu plătitorul și participanții aleși', async () => {
    mockApi();
    open('/dashboard', signedIn);
    userEvent.click(await screen.findByRole('button', { name: 'Adaugă cheltuială' }));

    const dialog = within(screen.getByRole('dialog', { name: 'Adaugă cheltuială' }));
    userEvent.type(dialog.getByLabelText('Pentru ce'), 'Cină');
    userEvent.type(dialog.getByLabelText('Suma'), '100,50');
    userEvent.selectOptions(dialog.getByLabelText('Grup'), 'Munte');
    userEvent.selectOptions(dialog.getByLabelText('Cine a plătit'), 'Dan');
    userEvent.click(dialog.getByRole('checkbox', { name: 'Dan' }));
    userEvent.click(dialog.getByRole('button', { name: 'Salvează cheltuiala' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(calls.find((call) => call.method === 'POST')).toMatchObject({
        path: '/Expense',
        body: { description: 'Cină', amount: 100.5, groupId: 7, payerId: 2, participantUserIds: [1] },
    });
    expect(screen.getByText('Cheltuiala a fost salvată.')).toBeInTheDocument();
});

test('o eroare de la API rămâne în fereastra deschisă', async () => {
    mockApi({ 'DELETE /Expense/5': { status: 400, body: { message: 'Cheltuiala are datorii deja achitate.' } } });
    open('/dashboard', signedIn);
    userEvent.click(await screen.findByRole('button', { name: 'Șterge Benzină' }));
    userEvent.click(screen.getByRole('button', { name: 'Șterge cheltuiala' }));
    expect(await screen.findByText('Cheltuiala are datorii deja achitate.')).toBeInTheDocument();
});

test('graficul arată partea mea pe luni și categorii', async () => {
    mockApi({
        'GET /Expense': { body: [
            { ...DATA['/Expense'][0], date: new Date().toISOString() },
            { id: 6, amount: 80, date: new Date().toISOString(), description: 'Pizza', payerId: 1, groupId: 7, shares: [{ userId: 2, amount: 80 }] },
        ] },
    });
    open('/dashboard', signedIn);
    const insights = within(await screen.findByRole('complementary', { name: /Partea ta/ }));
    expect(insights.getByText('Transport')).toBeInTheDocument();
    expect(insights.queryByText('Mâncare și ieșiri')).not.toBeInTheDocument();

    userEvent.click(insights.getAllByRole('button')[0]);
    expect(insights.getByText('Nicio cheltuială în luna aceasta.')).toBeInTheDocument();
});

test('adresele inexistente au pagina lor', () => {
    open('/nu-exista');
    expect(screen.getByRole('heading', { name: 'Pagina nu există' })).toBeInTheDocument();
});
