// Role ke hisaab se kahan jaana hai
export const homePath = (role) => `/${role}/dashboard`;
export const loginPath = (role) => (role === "admin" ? "/admin" : "/login");
