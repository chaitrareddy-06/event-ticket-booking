import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthPage from "./AuthPage.jsx";
import AdminPage from "./AdminPage.jsx";
import BookingsPage from "./BookingsPage.jsx";
import EventsPage from "./EventsPage.jsx";
import Home from "./Home.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/bookings" element={<BookingsPage />} />
        <Route path="/admin" element={<AdminPage />} />
        {/* The keys make React start each form empty when switching between them. */}
        <Route path="/login" element={<AuthPage key="login" isSignUp={false} />} />
        <Route path="/signup" element={<AuthPage key="signup" isSignUp />} />
      </Routes>
    </BrowserRouter>
  );
}
