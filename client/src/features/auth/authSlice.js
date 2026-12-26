import { createSlice } from '@reduxjs/toolkit';

const TOKEN_KEY = 'krikbuzz_token';
const USER_KEY = 'krikbuzz_user';

function loadStoredAuth() {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    const user = rawUser ? JSON.parse(rawUser) : null;
    return { token: token || null, user };
  } catch {
    return { token: null, user: null };
  }
}

const initial = loadStoredAuth();

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: initial.token,
    user: initial.user,
    isAuthenticated: Boolean(initial.token && initial.user),
  },
  reducers: {
    setCredentials(state, action) {
      const { token, user } = action.payload;
      state.token = token;
      state.user = user;
      state.isAuthenticated = true;
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.isAuthenticated = false;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
