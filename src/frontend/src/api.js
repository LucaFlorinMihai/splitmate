import { clearSession, getSession } from './session';

const API = (process.env.REACT_APP_API_BASE_URL || 'http://localhost:7252/api').replace(/\/+$/, '');

export const SESSION_EXPIRED_EVENT = 'splitmate:session-expired';

async function readErrorMessage(response, fallback) {
    try {
        const body = await response.json();
        return body.message || body.title || fallback;
    } catch {
        return fallback;
    }
}

async function request(path, { method = 'GET', body } = {}, fallbackMessage) {
    const session = getSession();
    const isFile = body instanceof FormData;
    const headers = {};
    if (session) headers.Authorization = `Bearer ${session.token}`;
    // Pentru fișiere, browserul pune singur Content-Type, cu tot cu "boundary".
    if (body && !isFile) headers['Content-Type'] = 'application/json';

    let response;
    try {
        response = await fetch(`${API}${path}`, {
            method,
            headers,
            body: body && !isFile ? JSON.stringify(body) : body,
        });
    } catch {
        throw new Error('Serverul nu răspunde. Verifică dacă API-ul este pornit și dacă ai internet.');
    }

    if (response.status === 401 && session) {
        clearSession();
        window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        throw new Error('Sesiunea a expirat. Intră din nou în cont.');
    }

    if (!response.ok) {
        throw new Error(await readErrorMessage(response, fallbackMessage));
    }

    return response.json();
}

// Conturi
export const register = (data) =>
    request('/User', { method: 'POST', body: data }, 'Contul nu a putut fi creat.');
export const login = (data) =>
    request('/User/login', { method: 'POST', body: data }, 'Nu te-am putut conecta.');
export const getUsers = () =>
    request('/User', {}, 'Persoanele nu au putut fi încărcate.');
export const updateProfile = (userId, data) =>
    request(`/User/${userId}/profile`, { method: 'PUT', body: data }, 'Profilul nu a putut fi salvat.');
export const changePassword = (userId, data) =>
    request(`/User/${userId}/password`, { method: 'PUT', body: data }, 'Parola nu a putut fi schimbată.');

// Prieteni
export const getFriends = () =>
    request('/Friends', {}, 'Prietenii nu au putut fi încărcați.');
export const addFriend = (email) =>
    request('/Friends', { method: 'POST', body: { email } }, 'Prietenul nu a putut fi adăugat.');
export const removeFriend = (friendId) =>
    request(`/Friends/${friendId}`, { method: 'DELETE' }, 'Prietenul nu a putut fi eliminat.');

// Grupuri
export const getGroups = () =>
    request('/Group', {}, 'Grupurile nu au putut fi încărcate.');
export const createGroup = (groupName) =>
    request('/Group', { method: 'POST', body: { groupName } }, 'Grupul nu a putut fi creat.');
export const deleteGroup = (groupId) =>
    request(`/Group/${groupId}`, { method: 'DELETE' }, 'Grupul nu a putut fi șters.');
export const addGroupMember = (groupId, userId) =>
    request(`/Group/${groupId}/members`, { method: 'POST', body: { userId } }, 'Persoana nu a putut fi adăugată.');
export const removeGroupMember = (groupId, userId) =>
    request(`/Group/${groupId}/members/${userId}`, { method: 'DELETE' }, 'Persoana nu a putut fi scoasă din grup.');

// Cheltuieli
export const getExpenses = () =>
    request('/Expense', {}, 'Cheltuielile nu au putut fi încărcate.');
export const addExpense = (data) =>
    request('/Expense', { method: 'POST', body: data }, 'Cheltuiala nu a putut fi salvată.');
export const addItemizedReceipt = (data) =>
    request('/Expense/itemized-receipt', { method: 'POST', body: data }, 'Bonul nu a putut fi salvat.');
export const updateExpense = (expenseId, data) =>
    request(`/Expense/${expenseId}`, { method: 'PUT', body: data }, 'Cheltuiala nu a putut fi modificată.');
export const deleteExpense = (expenseId) =>
    request(`/Expense/${expenseId}`, { method: 'DELETE' }, 'Cheltuiala nu a putut fi ștearsă.');

export function scanReceipt(file) {
    const body = new FormData();
    body.append('file', file);
    return request('/Ocr/scan', { method: 'POST', body }, 'Bonul nu a putut fi citit.');
}

// Datorii
export const getDebts = () =>
    request('/Debt', {}, 'Datoriile nu au putut fi încărcate.');
export const getDebtHistory = () =>
    request('/Debt/history', {}, 'Istoricul nu a putut fi încărcat.');
export const getDebtSummary = () =>
    request('/Debt/summary', {}, 'Balanța nu a putut fi încărcată.');
export const addDebt = (data) =>
    request('/Debt', { method: 'POST', body: data }, 'Datoria nu a putut fi salvată.');
export const setDebtPaid = (debtId, isPaid) =>
    request(`/Debt/${debtId}/paid`, { method: 'PUT', body: { isPaid } }, 'Datoria nu a putut fi actualizată.');
export const settleWith = (userId) =>
    request(`/Debt/settle/${userId}`, { method: 'POST' }, 'Datoriile nu au putut fi achitate.');
export const deleteDebt = (debtId) =>
    request(`/Debt/${debtId}`, { method: 'DELETE' }, 'Datoria nu a putut fi ștearsă.');
