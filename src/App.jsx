import Navbar from "./components/global/Navbar";
import Home from "./pages/home/Home";
import TrainsPage from "./pages/trains/TrainsPage";
import SeatSelectionPage from "./pages/seats/SeatSelectionPage";
import PassengerDetailsPage from "./pages/passengers/PassengerDetailsPage";
import PaymentPage from "./pages/payment/PaymentPage";
import BookingConfirmedPage from "./pages/booking/BookingConfirmedPage";
import MyBookingsPage from "./pages/bookings/MyBookingsPage";
import PnrStatusPage from "./pages/pnr/PnrStatusPage";
import HelpPage from "./pages/help/HelpPage";
import LoginPage from "./pages/auth/LoginPage";
import SignupPage from "./pages/auth/SignupPage";
import { Navigate, Route, Routes } from "react-router-dom";

function App() {  
  return (
    <div className="relative w-full min-h-screen flex flex-col pt-0 pb-16 min-[1100px]:pb-0">
      <Navbar />

      <main className="w-full">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/trains" element={<TrainsPage />} />
          <Route path="/trains/:trainNumber/seats" element={<SeatSelectionPage />} />
          <Route path="/trains/:trainNumber/passengers" element={<PassengerDetailsPage />} />
          <Route path="/trains/:trainNumber/payment" element={<PaymentPage />} />
          <Route path="/booking/confirmed/:bookingId" element={<BookingConfirmedPage />} />
          <Route path="/bookings" element={<MyBookingsPage />} />
          <Route path="/pnr-status" element={<PnrStatusPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;