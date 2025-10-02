import axios from 'axios';
const api = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://localhost:4000/api' });

export function setToken(t) { api.defaults.headers.common['Authorization'] = `Bearer ${t}`; }
export default api;
