import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import ProblemList from "./pages/ProblemList";
import ProblemDetail from "./pages/ProblemDetail";
import PracticeLessons from "./pages/PracticeLessons";
import Prep from "./pages/Prep";
import AdminTestCases from "./pages/AdminTestCases";
import ProtectedRoute from "./components/ProtectedRoute";
import AuthenticatedLayout from "./components/AuthenticatedLayout";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route element={<ProtectedRoute><AuthenticatedLayout /></ProtectedRoute>}>
                    <Route path="/dashboard" element={<StudentDashboard />} />
                    <Route path="/problems" element={<ProblemList />} />
                    <Route path="/problems/:id" element={<ProblemDetail />} />
                    <Route path="/learn/:slug?" element={<PracticeLessons />} />
                    <Route path="/prep" element={<Prep />} />
                    <Route path="/admin" element={<AdminTestCases />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
