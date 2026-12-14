
import axios from "axios";

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:5000/api",
});

// Attach login token automatically
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// BOOK API
export const getBooks = async (search = "") => {
  const response = await API.get(
    `/books?search=${encodeURIComponent(search)}`
  );
  return response.data;
};

export const addBook = async (book) => {
  const response = await API.post("/books", book);
  return response.data;
};

export const updateBook = async (id, book) => {
  const response = await API.put(`/books/${id}`, book);
  return response.data;
};

export const deleteBook = async (id) => {
  const response = await API.delete(`/books/${id}`);
  return response.data;
};

// ISSUE BOOK
export const issueBook = async (bookId, memberId) => {
  const response = await API.put(`/books/${bookId}/issue`, {
    memberId,
  });
  return response.data;
};

// RETURN BOOK
export const returnBook = async (bookId) => {
  const response = await API.put(`/books/${bookId}/return`);
  return response.data;
};

// MEMBER API
export const getMembers = async (search = "") => {
  const response = await API.get(
    `/members?search=${encodeURIComponent(search)}`
  );
  return response.data;
};

export const addMember = async (member) => {
  const response = await API.post("/members", member);
  return response.data;
};

export const deleteMember = async (id) => {
  const response = await API.delete(`/members/${id}`);
  return response.data;
};

// BORROWING HISTORY API
export const getLoanHistory = async (search = "") => {
  const response = await API.get(
    `/loans?search=${encodeURIComponent(search)}`
  );
  return response.data;
};

// ACTIVE LOANS
export const getActiveLoans = async () => {
  const response = await API.get("/loans/active");
  return response.data;
};

// LOAN STATISTICS API
export const getLoanStats = async () => {
  const response = await API.get("/loans/stats");
  return response.data;
};

export default API;
