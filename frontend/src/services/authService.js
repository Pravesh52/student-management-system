import api from "./api";
export const authService = {
  async login(credentials) {
    const { data } = await api.post("/auth/login", credentials);
    return data;
  },
  async me() {
    const { data } = await api.get("/auth/me");
    return data;
  },
  async changePassword(payload) {
    const { data } = await api.put("/auth/change-password", payload);
    return data;
  },
};
