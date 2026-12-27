
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import "./Login.css";

const BASE_URL =
    import.meta.env.VITE_API_URL ||
    "https://orbit-backend-94nx.onrender.com";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            const response = await axios.post(
                `${BASE_URL}/api/auth/loginuser`,
                {
                    email: email.trim().toLowerCase(),
                    password
                },
                {
                    withCredentials: true,
                    headers: {
                        "Content-Type": "application/json"
                    }
                }
            );

            console.log("Login Response:", response.data);

            const user = response.data.user;

            // Save user ID
            if (user?.id || user?._id) {
                localStorage.setItem(
                    "userId",
                    user.id || user._id
                );
            }

            // Keep token for existing application code
            if (response.data.token) {
                localStorage.setItem(
                    "token",
                    response.data.token
                );
            }

            console.log("Login Successful");

            navigate("/", { replace: true });

        } catch (err) {
            console.error(
                "Login Error:",
                err.response?.data || err.message
            );

            setError(
                err.response?.data?.message ||
                "Unable to connect to server. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">

                <h1>Welcome Back</h1>

                <p className="login-subtitle">
                    Login to continue to ORBIT
                </p>

                <form onSubmit={handleSubmit}>

                    <input
                        type="email"
                        placeholder="Enter Email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="email"
                        required
                    />

                    <input
                        type="password"
                        placeholder="Enter Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                    />

                    {error && (
                        <p className="login-error">
                            {error}
                        </p>
                    )}

                    <button
                        className="login-btn"
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>

                <div className="register-link">
                    Don't have an account?{" "}
                    <Link to="/register">
                        Register
                    </Link>
                </div>

            </div>
        </div>
    );
}

export default Login;
