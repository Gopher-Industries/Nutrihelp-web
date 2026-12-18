"use client"

import React, { useState, useContext, useEffect } from "react"
import { Eye, EyeOff } from "lucide-react"
import loginImage from "../../images/Nutrihelp.jpg"
import logoImage from "../../images/logos_black_icon.png"

// ADDED IMPORTS
import { toast } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import { UserContext } from "../../context/user.context"
import { useDarkMode } from "../DarkModeToggle/DarkModeContext"
import { useNavigate, useLocation, Link } from "react-router-dom"
import { API_BASE_URL } from "../../utils/authApi"
import { supabase } from "../../supabaseClient"
import GuestPrivacyNotice from "../../components/GuestMode/GuestPrivacyNotice"
import { GUEST_HOME_PATH, createGuestSession, isGuestModeEnabled } from "../../utils/guestMode"

const LOGIN_RATE_LIMIT_UNTIL_KEY = "nutrihelp_login_rate_limit_until_v1"
const DEFAULT_RATE_LIMIT_MS = 60 * 1000

const normalizeErrorText = (value) => String(value || "").trim().toLowerCase()

const isRateLimitedMessage = (value) => {
  const text = normalizeErrorText(value)
  return text.includes("too many requests") || text.includes("rate limit")
}

const readLoginRateLimitUntil = () => {
  if (typeof window === "undefined") return 0

  const raw = localStorage.getItem(LOGIN_RATE_LIMIT_UNTIL_KEY)
  const parsed = Number.parseInt(raw || "0", 10)
  if (!Number.isFinite(parsed)) return 0
  if (parsed > Date.now()) return parsed

  localStorage.removeItem(LOGIN_RATE_LIMIT_UNTIL_KEY)
  return 0
}

const persistLoginRateLimitUntil = (until) => {
  if (typeof window === "undefined") return

  if (!until || until <= Date.now()) {
    localStorage.removeItem(LOGIN_RATE_LIMIT_UNTIL_KEY)
    return
  }

  localStorage.setItem(LOGIN_RATE_LIMIT_UNTIL_KEY, String(until))
}

const parseRetryAfterMs = (retryAfterValue) => {
  if (!retryAfterValue) return 0

  const asSeconds = Number.parseInt(String(retryAfterValue), 10)
  if (Number.isFinite(asSeconds) && asSeconds > 0) {
    return asSeconds * 1000
  }

  const asDate = Date.parse(String(retryAfterValue))
  if (!Number.isFinite(asDate)) return 0

  return Math.max(0, asDate - Date.now())
}

const formatCooldown = (seconds) => {
  const safeSeconds = Math.max(0, Number(seconds) || 0)
  const minutes = Math.floor(safeSeconds / 60)
  const remain = safeSeconds % 60

  if (minutes <= 0) return `${remain}s`
  if (remain === 0) return `${minutes}m`
  return `${minutes}m ${remain}s`
}

export default function Login() {
  // Existing UI state (unchanged)

  const location = useLocation()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [errors, setErrors] = useState({ email: "", password: "" })
  const [rateLimitUntil, setRateLimitUntil] = useState(() => readLoginRateLimitUntil())
  const [clockNow, setClockNow] = useState(() => Date.now())

  // ADDED / MERGED logic state & context
  const [loading, setLoading] = useState(false)
  const { setCurrentUser } = useContext(UserContext)
  const [showGuestNotice, setShowGuestNotice] = useState(false)
  const guestModeEnabled = isGuestModeEnabled()
  const { darkMode } = useDarkMode()
  const navigate = useNavigate()

  const unwrapApiData = (payload) => (payload && typeof payload === "object" && "data" in payload ? payload.data : payload)

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const rateLimitSecondsLeft = Math.max(0, Math.ceil((rateLimitUntil - clockNow) / 1000))
  const isRateLimited = rateLimitSecondsLeft > 0

  const activateRateLimit = (retryAfterMs) => {
    const windowMs = Math.max(DEFAULT_RATE_LIMIT_MS, retryAfterMs || 0)
    const nextUntil = Date.now() + windowMs
    setRateLimitUntil(nextUntil)
    persistLoginRateLimitUntil(nextUntil)
    return windowMs
  }

  useEffect(() => {
    if (!rateLimitUntil) return

    const timer = window.setInterval(() => {
      const nextNow = Date.now()
      setClockNow(nextNow)

      if (nextNow >= rateLimitUntil) {
        setRateLimitUntil(0)
        persistLoginRateLimitUntil(0)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [rateLimitUntil])

  // validateLogin preserved but now calls handleSignIn on success (instead of alert)
  const validateLogin = async (e) => {
    e.preventDefault()
    if (loading) return

    if (isRateLimited) {
      toast.error(`Too many attempts. Please wait ${formatCooldown(rateLimitSecondsLeft)}.`)
      return
    }

    let valid = true
    const newErrors = { email: "", password: "" }

    if (!validateEmail(email)) {
      newErrors.email = "Enter valid email"
      valid = false
    }

    if (password.trim() === "") {
      newErrors.password = "Password required"
      valid = false
    }

    setErrors(newErrors)

    if (valid) {
      // previously: alert("Login successful")
      // now: perform the real sign-in flow (keeps UI intact)
      await handleSignIn()
    }
  }

  // Handles user sign-in using backend authentication API.

  const handleSignIn = async () => {
    if (loading) return
    if (isRateLimited) {
      toast.error(`Too many attempts. Please wait ${formatCooldown(rateLimitSecondsLeft)}.`)
      return
    }

    setLoading(true)

    try {
      // ✅ Use backend API for login (matches backend's bcrypt-based auth)
      const res = await fetch(`${API_BASE_URL}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      })

      const data = await res.json()
      const payload = unwrapApiData(data)

      // Handle MFA required (202 status) - redirect to MFA page
      if (res.status === 202) {
        toast.info(payload?.message || data.message || "MFA token sent to your email")
        navigate("/mfa", {
          state: {
            email: email.trim().toLowerCase(),
            password,
            rememberMe,
          },
        })
        return
      }

      if (res.status === 429) {
        const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"))
        const lockedMs = activateRateLimit(retryAfterMs)
        toast.error(
          payload?.error ||
            data?.error ||
            `Too many requests. Please try again in ${formatCooldown(Math.ceil(lockedMs / 1000))}.`
        )
        return
      }

      if (!res.ok) {
        const backendMessage = payload?.error || payload?.warning || data?.error || data?.warning || ""
        if (isRateLimitedMessage(backendMessage)) {
          const lockedMs = activateRateLimit(0)
          toast.error(`Too many requests. Please try again in ${formatCooldown(Math.ceil(lockedMs / 1000))}.`)
          return
        }

        toast.error(data.error || data.warning || "Invalid email or password")
        return
      }

      const user = payload?.user || data.user
      const accessToken =
        payload?.session?.accessToken || payload?.accessToken || payload?.token || data.token
      const refreshToken =
        payload?.session?.refreshToken || payload?.refreshToken || data.refreshToken || ""
      const expiresIn =
        payload?.session?.expiresIn || payload?.expiresIn || data.expiresIn || 0
      const tokenType =
        payload?.session?.tokenType || payload?.tokenType || data.tokenType || "Bearer"

      if (!user || !accessToken) {
        toast.error("Login session is incomplete. Please try again.")
        return
      }

      const userSession = {
        id: user.user_id,
        user_id: user.user_id,
        email: user.email,
        name: user.name,
        role: user.role || user.user_roles?.role_name || "user",
        token: accessToken,
        provider: "email",
      }

      localStorage.removeItem("sso_session")

      if (typeof setCurrentUser === "function") {
        setCurrentUser(userSession, {
          persist: rememberMe,
          accessToken,
          refreshToken,
          expiresIn,
          tokenType,
        })
      }

    toast.success("Welcome back!")
    navigate("/home")

  } catch (err) {
    console.error("Login error:", err)
    toast.error("Unable to sign in. Please try again later.")
  } finally {
    setLoading(false)
  }
}

  // Guest demo mode (on unless REACT_APP_GUEST_MODE === "false")
  const handleGuestAccept = () => {
    setShowGuestNotice(false)
    setCurrentUser(createGuestSession())
    navigate(GUEST_HOME_PATH)
  }

  // keep Google sign-in logic from old code (unchanged)
  const handleGoogleSignIn = async (event) => {
    event?.preventDefault()

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/home`,
          queryParams: { access_type: "offline", prompt: "consent" },
          skipBrowserRedirect: true,
        },
      })

      if (error) {
        throw error
      }

      if (!data?.url) {
        throw new Error("Google sign-in URL was not returned.")
      }

      window.location.assign(data.url)
    } catch (err) {
      console.error("Google sign-in error:", err)
      toast.error(err?.message || "Google sign-in failed. Please try again.")
    }
  }

  useEffect(() => {
  if (location.state?.message) {
    toast.success(location.state.message, {
      position: "top-right",
      autoClose: 4000,
      closeOnClick: true,
      pauseOnHover: true,
      draggable: false,
    })
  }
}, [location.state])


  // UI (unchanged structure) 
  const styles = {
    container: {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      minHeight: "100vh",
      backgroundColor: "#f5f5f5",
      padding: "20px",
      fontFamily: '"Poppins", sans-serif',
    },
    cardWrapper: {
      display: "flex",
      width: "100%",
      backgroundColor: "white",
      borderRadius: "28px",
      overflow: "hidden",
      boxShadow: "0 8px 35px rgba(0,0,0,0.18)",
      maxWidth: "1200px",
      animation: "fadeSlide 0.35s ease",
      height: "auto",
    },
    cardImage: {
      width: "40%",
      minHeight: "400px",
    },
    cardImageImg: {
      width: "100%",
      height: "100%",
      objectFit: "cover",
    },
    cardForm: {
      width: "60%",
      padding: "40px 52px",
      overflowY: "auto",
    },
    logoBlock: {
      textAlign: "center",
      marginBottom: "14px",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
    },
    logo: {
      width: "50px",
      marginBottom: "18px",
    },
    brandTitle: {
      fontSize: "22px",
      fontWeight: 600,
      margin: 0,
    },
    heading: {
      fontSize: "26px",
      marginBottom: "12px",
      fontWeight: 600,
      margin: "0 0 12px 0",
      textAlign: "center",
    },
    subtitle: {
      marginBottom: "20px",
      fontSize: "15px",
      color: "#555",
      textAlign: "center",
      lineHeight: 1.5,
    },
    field: {
      marginBottom: "12px",
    },
    label: {
      fontSize: "14px",
      fontWeight: 600,
      marginBottom: "5px",
      display: "block",
      color: "#000",
    },
    input: {
      width: "100%",
      padding: "12px 16px",
      borderRadius: "8px",
      border: "2px solid black",
      fontSize: "15px",
      fontFamily: "inherit",
      boxSizing: "border-box",
      backgroundColor: "transparent",
      color: "#000",
    },
    passwordWrap: {
      position: "relative",
      width: "100%",
    },
    passwordInput: {
      width: "100%",
      padding: "12px 50px 12px 16px",
      borderRadius: "8px",
      border: "2px solid black",
      fontSize: "15px",
      fontFamily: "inherit",
      boxSizing: "border-box",
      backgroundColor: "transparent",
      color: "#000",
    },
    passwordToggle: {
      position: "absolute",
      right: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      minWidth: "36px",
      minHeight: "36px",
      backgroundColor: "transparent",
      borderRadius: "50%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
      border: "none",
      padding: "0",
      color: "#666",
      transition: "all 0.2s ease",
    },
    checkboxInput: {
      width: "18px",
      height: "18px",
      cursor: "pointer",
      accentColor: "#000",
      display: "inline-block",
      marginTop: "1px",
    },
    error: {
      fontSize: "12px",
      color: "#ff0000",
      marginTop: "3px",
      margin: "3px 0 0 0",
    },
    rateLimitNotice: {
      margin: "0 0 12px 0",
      fontSize: "13px",
      color: "#b45309",
      backgroundColor: "#fff7ed",
      border: "1px solid #fed7aa",
      borderRadius: "8px",
      padding: "8px 10px",
      lineHeight: 1.45,
    },
    rememberRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      margin: "8px 0 12px 0",
      flexWrap: "wrap",
      gap: "10px",
    },
    rememberCheck: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      cursor: "pointer",
      fontSize: "14px",
      color: "#000",
      lineHeight: "1",
      userSelect: "none",
      paddingTop: "5px",
    },

    forgotLink: {
      fontSize: "14px",
      color: "black",
      textDecoration: "none",
      cursor: "pointer",
    },
    mainBtn: {
      width: "100%",
      padding: "12px",
      backgroundColor: "black",
      color: "white",
      borderRadius: "8px",
      border: "none",
      cursor: "pointer",
      fontSize: "15px",
      fontWeight: 600,
      marginBottom: "12px",
      fontFamily: "inherit",
      transition: "all 0.2s ease",
    },
    switchText: {
      marginBottom: "16px",
      fontSize: "14px",
      textAlign: "center",
    },
    switchLink: {
      color: "black",
      textDecoration: "underline",
      cursor: "pointer",
      fontWeight: 600,
    },
    divider: {
      textAlign: "center",
      margin: "4px 0 14px 0",
      position: "relative",
      fontSize: "14px",
    },
    dividerLine: {
      content: '""',
      position: "absolute",
      width: "42%",
      height: "1px",
      backgroundColor: "#ccc",
      top: "50%",
    },
    socialBox: {
      display: "flex",
      justifyContent: "center",
      width: "100%",
    },
    socialBtn: {
      width: "100%",
      maxWidth: "340px",
      padding: "13px 22px",
      borderRadius: "8px",
      border: "1px solid black",
      backgroundColor: "white",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      gap: "10px",
      cursor: "pointer",
      fontSize: "14px",
      fontWeight: 600,
      fontFamily: "inherit",
      transition: "all 0.3s ease",
      minHeight: "48px",
      color: "#111111",
      whiteSpace: "nowrap",
    },
    socialBtnLabel: {
      fontSize: "14px",
      fontWeight: 600,
      lineHeight: 1,
      color: "#111111",
      display: "inline-block",
      opacity: 1,
      visibility: "visible",
    },
  }

  return (
    <div style={styles.container}>
      <style>{`
        @keyframes fadeSlide {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }

        input::placeholder {
          color: #888;
          opacity: 1;
          font-weight: 400;
        }

        input:focus {
          outline: none;
          border-color: #333;
          background-color: rgba(0,0,0,0.02);
        }

        /* REAL RESPONSIVE FIX */
        @media (max-width: 768px) {
          .card-wrapper {
            flex-direction: column !important;
            min-height: auto !important;
          }
          .card-image, 
          .card-form {
            width: 100% !important;
          }
          .card-image {
            height: 240px !important;
          }
          .card-form {
            padding: 30px 24px !important;
          }
        }

        @media (max-width: 480px) {
          .card-image { height: 180px !important; }
          .card-form { padding: 24px 16px !important; }
          .login-social-btn { max-width: 100% !important; }
        }
      `}</style>

      <div style={styles.cardWrapper} className="card-wrapper">
        <div style={styles.cardImage} className="card-image">
          <img src={loginImage} style={styles.cardImageImg} alt="NutriHelp" />
        </div>

        <div style={styles.cardForm} className="card-form">
          <div style={styles.logoBlock}>
            <img src={logoImage} alt="Logo" style={styles.logo} />
            <h2 style={styles.brandTitle}>NutriHelp</h2>
          </div>

          <h1 style={styles.heading}>Welcome Back</h1>
          <p style={styles.subtitle}>Login to continue your personalized nutrition insights and wellness tracking.</p>

          <form onSubmit={validateLogin}>
            <div style={styles.field}>
              <label style={styles.label}>Email</label>
              <input type="email" style={styles.input}
                value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
              />
              {errors.email && <p style={styles.error}>{errors.email}</p>}
            </div>

            <div style={styles.field}>
              <label style={styles.label}>Password</label>
              <div style={styles.passwordWrap}>
                <input
                  type={showPassword ? "text" : "password"}
                  style={styles.passwordInput}
                  className="password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={styles.passwordToggle}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {errors.password && <p style={styles.error}>{errors.password}</p>}
            </div>

            <div style={styles.rememberRow}>
              <label style={styles.rememberCheck}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  style={styles.checkboxInput}
                />
                Remember Me
              </label>

              <Link to="/forgot" style={styles.forgotLink}>
                Forgot Password?
              </Link>
            </div>

            <button type="submit" style={styles.mainBtn} disabled={loading || isRateLimited}>
              {loading
                ? "Signing in..."
                : isRateLimited
                  ? `Try again in ${formatCooldown(rateLimitSecondsLeft)}`
                  : "Sign In"}
            </button>

            {isRateLimited ? (
              <p style={styles.rateLimitNotice}>
                Too many login attempts. Please wait {formatCooldown(rateLimitSecondsLeft)} before trying again.
              </p>
            ) : null}
          </form>

          <p style={styles.switchText}>
            Don't have an account?{" "}
            <Link to="/signup" style={styles.switchLink}>
              Create Account
            </Link>
          </p>


          <div style={styles.divider}>
            <span style={{ backgroundColor: "white", padding: "0 8px", position: "relative", zIndex: 1 }}>
              or
            </span>
            <div style={{ ...styles.dividerLine, left: 0 }} />
            <div style={{ ...styles.dividerLine, right: 0 }} />
          </div>

          {/* Social Buttons */}
          <div style={styles.socialBox}>
            <button type="button" style={styles.socialBtn} className="login-social-btn" onClick={handleGoogleSignIn}>
              <span aria-hidden="true" style={{ display: "flex", alignItems: "center" }}>
                <svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="24" height="24" viewBox="0 0 48 48">
                  <path
                    fill="#FFC107"
                    d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
                  ></path>
                  <path
                    fill="#FF3D00"
                    d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
                  ></path>
                  <path
                    fill="#4CAF50"
                    d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
                  ></path>
                  <path
                    fill="#1976D2"
                    d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
                  ></path>
                </svg>
              </span>
              <span style={styles.socialBtnLabel}>Continue with Google</span>
            </button>
          </div>

          {guestModeEnabled ? (
            <div style={{ ...styles.socialBox, marginTop: "12px" }}>
              <button
                type="button"
                style={styles.socialBtn}
                className="login-social-btn"
                onClick={() => setShowGuestNotice(true)}
              >
                <span style={styles.socialBtnLabel}>Continue as Guest</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {guestModeEnabled && showGuestNotice ? (
        <GuestPrivacyNotice onAccept={handleGuestAccept} onCancel={() => setShowGuestNotice(false)} />
      ) : null}
    </div>
  )
}
