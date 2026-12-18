import { useState } from "react";

import {
    User,
    Palette,
    Target,
    Clock3,
    ShieldCheck,
    Save,
    Check,
    LockKeyhole
} from "lucide-react";

import {
    saveSettings,
    changePassword
} from "../services/settingsApi";

import "./Settings.css";


const themes = [

    {
        id: "dark",
        name: "Midnight Indigo",
        background: "#0c0e19",
        surface: "#20243a",
        accent: "#9178ff"
    },

    {
        id: "light",
        name: "Minimal Light",
        background: "#f5f6fb",
        surface: "#ffffff",
        accent: "#6446d8"
    },

    {
        id: "forest",
        name: "Forest",
        background: "#071a14",
        surface: "#14352a",
        accent: "#34d399"
    },

    {
        id: "paper",
        name: "Paper",
        background: "#f8f3e8",
        surface: "#fffdf7",
        accent: "#a16207"
    }

];


const avatars = [
    "initials",
    "🚀",
    "💻",
    "🎯",
    "📚",
    "🏏",
    "⚡"
];


function Settings({
    profile,
    onSaved
}) {

    const [form, setForm] = useState(profile);

    const [busy, setBusy] = useState(false);

    const [message, setMessage] = useState("");

    const [error, setError] = useState("");

    const [currentPassword, setCurrentPassword] =
        useState("");

    const [newPassword, setNewPassword] =
        useState("");

    const [confirmPassword, setConfirmPassword] =
        useState("");


    function updateField(field, value) {

        setForm(previous => ({

            ...previous,

            [field]: value

        }));

    }


    async function handleSave(event) {

        event.preventDefault();

        if (busy) return;

        try {

            setBusy(true);

            setError("");

            setMessage("");

            const updatedProfile = {

                ...form,

                name: form.name.trim(),

                bio: form.bio.trim()

            };

            await saveSettings(updatedProfile);

            onSaved(updatedProfile);

            setForm(updatedProfile);

            setMessage(
                "Your preferences have been saved."
            );

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);

        }

    }


    async function handlePassword(event) {

        event.preventDefault();

        setError("");

        setMessage("");

        if (newPassword !== confirmPassword) {

            setError("New passwords do not match");

            return;

        }

        try {

            setBusy(true);

            await changePassword({

                currentPassword,

                newPassword

            });

            window.alert(
                "Password changed. Please sign in again."
            );

            window.location.hash = "/";

            window.location.reload();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);

        }

    }


    function numberField(
        title,
        field,
        min,
        max
    ) {

        return (

            <label className="settings-field">

                {title}

                <input
                    type="number"
                    min={min}
                    max={max}
                    value={form[field]}
                    onChange={event =>
                        updateField(
                            field,
                            event.target.value === ""
                                ? ""
                                : Number(event.target.value)
                        )
                    }
                    required
                />

            </label>

        );

    }


    return (

        <div className="page-content settings-page">


            <form
                className="settings-form"
                onSubmit={handleSave}
            >

                {/* PROFILE */}

                <section className="settings-panel">

                    <div className="settings-heading">

                        <User size={23} />

                        <div>

                            <h2>Personal Information</h2>

                            <p>
                                Manage your identity and profile.
                            </p>

                        </div>

                    </div>


                    <div className="profile-preview">

                        <div className="profile-large-avatar">

                            {form.avatar === "initials"
                                ? form.name.trim().charAt(0).toUpperCase()
                                    || "?"
                                : form.avatar}

                        </div>

                        <div>

                            <h3>{form.name}</h3>

                            <p>{form.email}</p>

                        </div>

                    </div>


                    <div className="avatar-options">

                        {avatars.map(avatar => (

                            <button
                                type="button"
                                key={avatar}
                                className={
                                    form.avatar === avatar
                                        ? "selected-avatar"
                                        : ""
                                }
                                aria-pressed={form.avatar === avatar}
                                onClick={() =>
                                    updateField("avatar", avatar)
                                }
                            >

                                {avatar === "initials"
                                    ? form.name.charAt(0).toUpperCase()
                                        || "?"
                                    : avatar}

                            </button>

                        ))}

                    </div>


                    <div className="settings-grid">

                        <label className="settings-field">

                            Full Name

                            <input
                                type="text"
                                value={form.name}
                                onChange={event =>
                                    updateField(
                                        "name",
                                        event.target.value
                                    )
                                }
                                minLength={2}
                                maxLength={100}
                                required
                            />

                        </label>


                        <label className="settings-field">

                            Email Address

                            <input
                                type="email"
                                value={form.email}
                                readOnly
                            />

                        </label>

                    </div>


                    <label className="settings-field">

                        About Me

                        <textarea
                            rows={4}
                            value={form.bio}
                            maxLength={250}
                            placeholder="Write something about yourself..."
                            onChange={event =>
                                updateField(
                                    "bio",
                                    event.target.value
                                )
                            }
                        />

                        <small>
                            {form.bio.length}/250 characters
                        </small>

                    </label>

                </section>


                {/* THEMES */}

                <section className="settings-panel">

                    <div className="settings-heading">

                        <Palette size={23} />

                        <div>

                            <h2>Appearance</h2>

                            <p>
                                Choose your preferred workspace theme.
                            </p>

                        </div>

                    </div>


                    <div className="settings-themes">

                        {themes.map(theme => (

                            <button
                                type="button"
                                key={theme.id}
                                className={`theme-preview-card ${
                                    form.theme === theme.id
                                        ? "theme-selected"
                                        : ""
                                }`}
                                aria-pressed={form.theme === theme.id}
                                onClick={() =>
                                    updateField(
                                        "theme",
                                        theme.id
                                    )
                                }
                            >

                                <div
                                    className="theme-preview"
                                    style={{
                                        background: theme.background
                                    }}
                                >

                                    <div
                                        className="preview-sidebar"
                                        style={{
                                            background: theme.surface
                                        }}
                                    >

                                        <i
                                            style={{
                                                background: theme.accent
                                            }}
                                        />

                                    </div>


                                    <div className="preview-body">

                                        <div
                                            style={{
                                                background: theme.accent
                                            }}
                                        />

                                        <div
                                            style={{
                                                background: theme.surface
                                            }}
                                        />

                                        <div
                                            style={{
                                                background: theme.surface
                                            }}
                                        />

                                    </div>

                                </div>


                                <div className="theme-caption">

                                    {theme.name}

                                    {form.theme === theme.id && (

                                        <Check size={17} />

                                    )}

                                </div>

                            </button>

                        ))}

                    </div>

                </section>


                {/* PRODUCTIVITY GOALS */}

                <section className="settings-panel">

                    <div className="settings-heading">

                        <Target size={23} />

                        <div>

                            <h2>Productivity Goals</h2>

                            <p>
                                Set realistic daily targets.
                            </p>

                        </div>

                    </div>


                    <div className="settings-grid">

                        {numberField(
                            "Daily Task Goal",
                            "daily_task_goal",
                            1,
                            100
                        )}


                        {numberField(
                            "Daily Focus Goal (minutes)",
                            "daily_focus_goal",
                            1,
                            1440
                        )}

                    </div>

                </section>


                {/* FOCUS PREFERENCES */}

                <section className="settings-panel">

                    <div className="settings-heading">

                        <Clock3 size={23} />

                        <div>

                            <h2>Focus Preferences</h2>

                            <p>
                                Set default Pomodoro durations.
                            </p>

                        </div>

                    </div>


                    <div className="settings-grid focus-preferences">

                        {numberField(
                            "Focus (minutes)",
                            "focus_duration",
                            1,
                            180
                        )}


                        {numberField(
                            "Short Break",
                            "short_break",
                            1,
                            60
                        )}


                        {numberField(
                            "Long Break",
                            "long_break",
                            1,
                            120
                        )}

                    </div>

                </section>


                <button
                    type="submit"
                    className="add-button settings-save"
                    disabled={busy}
                >

                    <Save size={19} />

                    {busy ? "Saving..." : "Save Changes"}

                </button>

            </form>


            {message && (

                <div className="success-banner" role="status">

                    <Check size={22} />

                    <p>{message}</p>

                </div>

            )}


            {error && (

                <div className="error" role="alert">
                    {error}
                </div>

            )}


            {/* ACCOUNT SECURITY */}

            <section className="settings-panel security-panel">

                <div className="settings-heading">

                    <ShieldCheck size={23} />

                    <div>

                        <h2>Account Security</h2>

                        <p>
                            Changing your password signs you out
                            on all devices.
                        </p>

                    </div>

                </div>


                <form
                    className="settings-form"
                    onSubmit={handlePassword}
                >

                    <label className="settings-field">

                        Current Password

                        <input
                            type="password"
                            value={currentPassword}
                            autoComplete="current-password"
                            onChange={event =>
                                setCurrentPassword(
                                    event.target.value
                                )
                            }
                            required
                        />

                    </label>


                    <div className="settings-grid">

                        <label className="settings-field">

                            New Password

                            <input
                                type="password"
                                autoComplete="new-password"
                                value={newPassword}
                                minLength={12}
                                onChange={event =>
                                    setNewPassword(
                                        event.target.value
                                    )
                                }
                                required
                            />

                        </label>


                        <label className="settings-field">

                            Confirm Password

                            <input
                                type="password"
                                autoComplete="new-password"
                                value={confirmPassword}
                                minLength={12}
                                onChange={event =>
                                    setConfirmPassword(
                                        event.target.value
                                    )
                                }
                                required
                            />

                        </label>

                    </div>


                    <button
                        className="add-button settings-save"
                        disabled={busy}
                    >

                        <LockKeyhole size={18} />

                        Update Password

                    </button>

                </form>

            </section>

        </div>

    );

}

export default Settings;