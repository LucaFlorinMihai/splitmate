const USER_KEY = 'splitmate_user';

function readFrom(storage) {
    try {
        const session = JSON.parse(storage.getItem(USER_KEY));
        return session?.id && session?.token ? session : null;
    } catch {
        return null;
    }
}

export function getSession() {
    return readFrom(sessionStorage) || readFrom(localStorage);
}

/** remember: păstrează sesiunea și după închiderea browserului. */
export function startSession(session, remember = true) {
    clearSession();
    (remember ? localStorage : sessionStorage).setItem(USER_KEY, JSON.stringify(session));
}

export function updateSession(changes) {
    const storage = readFrom(sessionStorage) ? sessionStorage : localStorage;
    const session = readFrom(storage);
    if (session) {
        storage.setItem(USER_KEY, JSON.stringify({ ...session, ...changes }));
    }
}

export function clearSession() {
    sessionStorage.removeItem(USER_KEY);
    localStorage.removeItem(USER_KEY);
}
