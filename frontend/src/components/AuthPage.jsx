import { useState } from "react";

import {
    Layers,
    Mail,
    LockKeyhole,
    User,
    Eye,
    EyeOff,
    ArrowRight,
    CheckCircle2
} from "lucide-react";

import {
    loginUser,
    registerUser
} from "../services/authApi";

import "./AuthPage.css";


function AuthPage({ onSuccess }) {

    const [register, setRegister] = useState(false);

    const [name, setName] = useState("");

    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");


    async function handleSubmit(event) {

        event.preventDefault();

        if (loading) return;

        setLoading(true);

        setError("");

        try {

            const result = register

                ? await registerUser({
                    name,
                    email,
                    password
                })

                : await loginUser({
                    email,
                    password
                });

            onSuccess(result.user);

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);

        }

    }


    function changeMode() {

        setRegister(previous => !previous);

        setPassword("");

        setError("");

    }


    return (

        <div className="auth-page">

            <div className="auth-container">

                <section className="auth-intro">

                    <div className="auth-logo">

                        <Layers size={35} />

                        DayFlow<span>.</span>

                    </div>

                    <div>

                        <p className="auth-eyebrow">
                            YOUR PERSONAL WORKSPACE
                        </p>

                        <h1>
                            Plan your day.
                            <br />
                            Build better
                            <br />
                            <span>habits.</span>
                        </h1>

                        <p className="auth-description">
                            Bring your tasks, study sessions,
                            habits and progress together in one place.
                        </p>

                        <div className="auth-benefits">

                            <p>
                                <CheckCircle2 size={19} />
                                Organize daily tasks
                            </p>

                            <p>
                                <CheckCircle2 size={19} />
                                Build consistent routines
                            </p>

                            <p>
                                <CheckCircle2 size={19} />
                                Track your productivity
                            </p>

                        </div>

                    </div>

                    <small>
                        DayFlow · Personal productivity workspace
                    </small>

                </section>


                <section className="auth-form-section">

                    <div className="auth-form-box">

                        <div className="auth-mobile-logo">

                            <Layers size={29} />

                            DayFlow.

                        </div>

                        <h2>
                            {register
                                ? "Create your account"
                                : "Welcome back"}
                        </h2>

                        <p className="auth-subtitle">

                            {register
                                ? "Start building your daily routine."
                                : "Sign in to continue your progress."}

                        </p>


                        <form
                            className="auth-form"
                            onSubmit={handleSubmit}
                        >

                            {register && (

                                <label>

                                    Full Name

                                    <div className="auth-input">

                                        <User size={19} />

                                        <input
                                            type="text"
                                            value={name}
                                            placeholder="Your full name"
                                            onChange={event =>
                                                setName(event.target.value)
                                            }
                                            autoComplete="name"
                                            minLength={2}
                                            maxLength={100}
                                            required
                                        />

                                    </div>

                                </label>

                            )}


                            <label>

                                Email Address

                                <div className="auth-input">

                                    <Mail size={19} />

                                    <input
                                        type="email"
                                        value={email}
                                        placeholder="you@example.com"
                                        onChange={event =>
                                            setEmail(event.target.value)
                                        }
                                        autoComplete="email"
                                        required
                                    />

                                </div>

                            </label>


                            <label>

                                Password

                                <div className="auth-input">

                                    <LockKeyhole size={19} />

                                    <input
                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }
                                        value={password}
                                        placeholder="Enter your password"
                                        onChange={event =>
                                            setPassword(event.target.value)
                                        }
                                        autoComplete={
                                            register
                                                ? "new-password"
                                                : "current-password"
                                        }
                                        minLength={
                                            register ? 12 : 1
                                        }
                                        required
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(
                                                previous => !previous
                                            )
                                        }
                                        aria-label="Toggle password visibility"
                                    >

                                        {showPassword
                                            ? <EyeOff size={19} />
                                            : <Eye size={19} />}

                                    </button>

                                </div>

                            </label>


                            {register && (

                                <small>
                                    Use at least 12 characters.
                                </small>

                            )}


                            {error && (

                                <div className="auth-error" role="alert">

                                    {error}

                                </div>

                            )}


                            <button
                                className="auth-submit"
                                disabled={loading}
                            >

                                {loading
                                    ? "Please wait..."
                                    : register
                                    ? "Create Account"
                                    : "Sign In"}

                                <ArrowRight size={20} />

                            </button>

                        </form>


                        <div className="auth-switch">

                            {register
                                ? "Already have an account?"
                                : "Don't have an account?"}

                            <button
                                type="button"
                                onClick={changeMode}
                                disabled={loading}
                            >

                                {register ? "Sign In" : "Sign Up"}

                            </button>

                        </div>

                    </div>

                </section>

            </div>

        </div>

    );

}

export default AuthPage;