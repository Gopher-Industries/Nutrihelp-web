import React, { useContext, useEffect, useState } from "react";
import "semantic-ui-css/semantic.min.css";
import "./App.css";
import { initializeFontSize } from "./utils/fontSizeManager";
import { initializeSeniorMode } from "./utils/seniorModeManager";
import "./styles/global-dark-mode.css";
import "./styles/root-style-system.css";
import "./styles/senior-mode.css";

import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation
} from "react-router-dom";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { UserContext } from "./context/user.context";

import Login from "./routes/Login/Login";
import SignUp from "./routes/SignUp/SignUp";
import ForgotPassword from "./routes/ForgotPassword/ForgotPassword";
import ForgotPasswordVerify from "./routes/ForgotPassword/ForgotPasswordVerify";
import ForgotPasswordReset from "./routes/ForgotPassword/ForgotPasswordReset";
import CreateRecipe from "./routes/CreateRecipe/CreateRecipe";
import SearchRecipes from "./routes/SearchRecipes/SearchRecipes";
import CategoryResults from "./routes/SearchRecipes/CategoryResults";
import YourPreferences from './routes/UI-Only-Pages/YourPreferences/YourPreferences';
import UserProfilePage from "./routes/UI-Only-Pages/UserProfilePage/userprofile";
import Home from "./routes/Home/Home";
import DietaryRequirements from "./routes/UI-Only-Pages/DietaryRequirements/DietaryRequirements";
import ScanProducts from "./routes/UI-Only-Pages/ScanProducts/ScanProducts";
import ScanMealReview from "./routes/UI-Only-Pages/ScanProducts/ScanMealReview";
import Menu from "./routes/UI-Only-Pages/Menu/Menu";
import Recipe from "./routes/MyRecipe/Recipe";
import Appointment from "./routes/UI-Only-Pages/Appointment/Appointment";
import newMenu from "./routes/NewMenu/newMenu";
import Meal from "./routes/Meal/Meal";
import MealDetail from "./routes/Meal/MealDetail";
import Scan from "./routes/ScanBarcode/Scan.jsx"
import MFAform from "./routes/MFA/MFAform";
import Dashboard from "./routes/NewMenu/Dashboard";
import AuthenticateRoute from "./routes/AuthenticateRoute/AuthenticateRoute";
import InternalAdminRoute from "./routes/AuthenticateRoute/InternalAdminRoute";
import MainNavbar from "./components/MainNavbar";
import FAQ from "./routes/FAQ/faq";
import NutritionCalculator from "./routes/UI-Only-Pages/NutritionCalculator/NutritionCalculator";
import HealthNews from "./routes/HealthNews/HealthNews";
import NewsDetail from "./routes/HealthNews/NewsDetail";
import FoodPreferences from "./routes/FoodPreferences/FoodPreferences";
import HealthTools from "./routes/HealthTools/HealthTools";
import RecipeRating from "./routes/RecipeRating/RecipeRating";
import ShoppingList from "./routes/UI-Only-Pages/ShoppingList/ShoppingList";
import MealRecipeDetail from "./routes/Meal/MealRecipeDetail";
import SymptomAssessment from "./routes/SymptomAssessment/SymptomAssessment";
import Leaderboard from "./routes/LeaderBoard/leaderBoard";
import ObesityPredictor from "./routes/survey/ObesityPredictor";
import Predictionresult from "./routes/survey/predictionresult";
import UiTimer from "./routes/UiTimer/UiTimer";
import Settings from "./routes/Settings/Settings";
import HealthFAQ from "./routes/HealthFAQ/HealthFAQ";
import FitnessRoadmap from "./routes/survey/FitnessRoadmap";
import Community from "./routes/Community/Community";
import ChatPage from "./routes/chat/ChatPage";
import PostDetail from "./routes/Community/PostDetail";
import ScanBarcode from "./routes/ScanBarcode/ScanBarcode";
import FoodDetails from "./routes/UI-Only-Pages/ScanProducts/FoodDetails";
import UploadHistory from "./routes/UI-Only-Pages/ScanProducts/UploadHistory";
import AuthCallback from "./pages/AuthCallback";
import DailyPlanEdit from "./routes/DailyPlan/DailyPlanEdit";
import Account from "./routes/Account/Account.js";
import TextToSpeechControl from "./components/TextToSpeech/TextToSpeech";
import AdminAuditDashboard from "./routes/AdminAudit/AdminAuditDashboard";
import AdminDataCenter from "./routes/Admin/AdminDataCenter";
import AdminRecipeLibraryPage from "./routes/Admin/AdminRecipeLibraryPage";
import { isAuthPath } from "./utils/ttsRouteUtils";
import ElderlyUtilityHub from "./components/Accessibility/ElderlyUtilityHub";
import ScrollToTop from "./components/ScrollToTop/ScrollToTop";
import { assistantPreviewPath } from "./routes/Assistants/AssistantNavLink";

const LocalAssistantJourney = process.env.NODE_ENV === "development"
  ? React.lazy(() => import("./routes/Assistants/AssistantPreview").then(module => ({ default: module.AssistantJourney })))
  : null;

/* -------------------------------
   GLOBAL AUTHENTICATED LAYOUT
-------------------------------- */
function GlobalAuthenticatedLayout() {
  const location = useLocation();
  const { currentUser } = useContext(UserContext);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const emergencyContactUserKey =
    currentUser?.id || currentUser?.user_id || currentUser?.email || "";

  const shouldHideGlobalControls = isAuthPath(location.pathname);

  useEffect(() => {
    const openAssistant = () => setAssistantOpen(true);
    window.addEventListener("nutrihelp:open-assistant", openAssistant);
    return () => window.removeEventListener("nutrihelp:open-assistant", openAssistant);
  }, []);

  if (shouldHideGlobalControls) return null;

  return (
    <>
      <MainNavbar />
      {currentUser ? <TextToSpeechControl hideLauncher /> : null}
      {currentUser ? <ElderlyUtilityHub userKey={emergencyContactUserKey} /> : null}
      {currentUser && assistantOpen ? (
        <ChatPage compact onClose={() => setAssistantOpen(false)} />
      ) : null}
    </>
  );
}

function CanonicalMealRedirect() {
  const location = useLocation();
  return (
    <Navigate
      to={`${location.pathname.toLowerCase()}${location.search}${location.hash}`}
      replace
    />
  );
}

function RouteScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.pathname]);

  return null;
}

import WeeklyMealPlanPage from './routes/Meal/WeeklyMealPlanPage';

function App() {
  const { currentUser, authReady } = useContext(UserContext);

  useEffect(() => {
    initializeFontSize();
    initializeSeniorMode();
  }, []);

  return (
    <Router>
      <RouteScrollToTop />
      <ScrollToTop />

      {/* Show navbar only on allowed pages */}
      <GlobalAuthenticatedLayout />

      <ToastContainer />

      <Routes>
        {LocalAssistantJourney && (
          <Route path={assistantPreviewPath} element={
            <AuthenticateRoute>
              <React.Suspense fallback={<p>Loading…</p>}>
                <LocalAssistantJourney />
              </React.Suspense>
            </AuthenticateRoute>
          } />
        )}
        <Route
          path="/"
          element={
            !authReady ? null : currentUser ? <Navigate to="/home" /> : <Navigate to="/login" />
          }
        />

        {/* PUBLIC ROUTES */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />


        {/* Forgot password flow */}
        {/* legacy route */}
        <Route path="/forgotPassword" element={<ForgotPassword />} />
        {/* new multi-step flow routes */}
        <Route path="/forgot" element={<ForgotPassword />} />
        <Route path="/forgot/verify" element={<ForgotPasswordVerify />} />
        <Route path="/forgot/reset" element={<ForgotPasswordReset />} />

        <Route path="/mfa" element={<MFAform />} />

        <Route
          path="/home"
          element={
            <AuthenticateRoute>
              <Home />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/faq"
          element={
            <AuthenticateRoute>
              <FAQ />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <AuthenticateRoute>
              <Leaderboard />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/community"
          element={
            <AuthenticateRoute>
              <Community />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <AuthenticateRoute>
              <ChatPage />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/community/post/:postId"
          element={
            <AuthenticateRoute>
              <PostDetail />
            </AuthenticateRoute>
          }
        />

        <Route
          path="/survey"
          element={
            <AuthenticateRoute>
              <ObesityPredictor />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/survey/result"
          element={
            <AuthenticateRoute>
              <Predictionresult />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/roadmap"
          element={
            <AuthenticateRoute>
              <FitnessRoadmap />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/Scan"
          element={
            <AuthenticateRoute>
              <Scan />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/scan"
          element={
            <AuthenticateRoute>
              <Scan />
            </AuthenticateRoute>
          }
        />
        <Route caseSensitive path="/Meal/*" element={<CanonicalMealRedirect />} />
        <Route
          path="/dish/detail"
          element={
            <AuthenticateRoute>
              <MealDetail />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/meal/detail"
          element={
            <AuthenticateRoute>
              <MealDetail />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/account"
          element={
            <AuthenticateRoute>
              <Account />
            </AuthenticateRoute>
          }
        />
        {/* PRIVATE ROUTES */}
        <Route
          path="/daily-plan-edit"
          element={
            <AuthenticateRoute>
              <DailyPlanEdit />
            </AuthenticateRoute>
          }
        />

        <Route
          path="createRecipe"
          element={
            <AuthenticateRoute>
              <CreateRecipe />
            </AuthenticateRoute>
          }
        />

        <Route
          path="searchRecipes"
          element={
            <AuthenticateRoute>
              <SearchRecipes />
            </AuthenticateRoute>
          }
        />

        <Route
          path="searchRecipes/:category"
          element={
            <AuthenticateRoute>
              <CategoryResults />
            </AuthenticateRoute>
          }
        />

        <Route
          path="yourPreferences"
          element={
            <AuthenticateRoute>
              <YourPreferences />
            </AuthenticateRoute>
          }
        />

        <Route
          path="userProfile"
          element={
            <AuthenticateRoute>
              <UserProfilePage />
            </AuthenticateRoute>
          }
        />

        <Route
          path="appointment"
          element={
            <AuthenticateRoute>
              <Appointment />
            </AuthenticateRoute>
          }
        />

        <Route
          path="dietary-requirements"
          element={
            <AuthenticateRoute>
              <DietaryRequirements />
            </AuthenticateRoute>
          }
        />

        <Route
          path="scan-products"
          element={
            <AuthenticateRoute>
              <ScanProducts />
            </AuthenticateRoute>
          }
        />
        <Route
          path="scan-review"
          element={
            <AuthenticateRoute>
              <ScanMealReview />
            </AuthenticateRoute>
          }
        />
        <Route
          path="food-details/:foodName"
          element={
            <AuthenticateRoute>
              <FoodDetails />
            </AuthenticateRoute>
          }
        />
        <Route
          path="upload-history"
          element={
            <AuthenticateRoute>
              <UploadHistory />
            </AuthenticateRoute>
          }
        />

        <Route
          path="recipe-rating"
          element={
            <AuthenticateRoute>
              <RecipeRating />
            </AuthenticateRoute>
          }
        />

        <Route
          path="ui-timer"
          element={
            <AuthenticateRoute>
              <UiTimer />
            </AuthenticateRoute>
          }
        />

        <Route
          path="menu"
          element={
            <AuthenticateRoute>
              <Menu />
            </AuthenticateRoute>
          }
        />

        <Route
          path="recipe"
          element={
            <AuthenticateRoute>
              <Recipe />
            </AuthenticateRoute>
          }
        />

        <Route
          path="/recipe/:id"
          element={
            <AuthenticateRoute>
              <MealRecipeDetail />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/meal"
          element={
            <AuthenticateRoute>
              <Meal />
            </AuthenticateRoute>
          }
        />
        <Route
          path="/meal/:preselectedMealType"
          element={
            <AuthenticateRoute>
              <Meal />
            </AuthenticateRoute>
          }
        />

        <Route
          path="/weekly-plan"
          element={
            <AuthenticateRoute>
              <WeeklyMealPlanPage />
            </AuthenticateRoute>
          }
        />


        <Route path="/auth/callback" element={<AuthCallback />} />

        <Route
          path="nutrition-calculator"
          element={
            <AuthenticateRoute>
              <NutritionCalculator />
            </AuthenticateRoute>
          }
        />

        <Route
          path="/preferences"
          element={
            <AuthenticateRoute>
              <FoodPreferences />
            </AuthenticateRoute>
          }
        />

        <Route
          path="/symptomassessment"
          element={
            <AuthenticateRoute>
              <SymptomAssessment />
            </AuthenticateRoute>
          }
        />

        <Route
          path="healthnews"
          element={
            <AuthenticateRoute>
              <HealthNews />
            </AuthenticateRoute>
          }
        />

        <Route
          path="healthnews/:id"
          element={
            <AuthenticateRoute>
              <NewsDetail />
            </AuthenticateRoute>
          }
        />

        <Route
          path="dashboard"
          element={
            <AuthenticateRoute>
              <Dashboard />
            </AuthenticateRoute>
          }
        />

        <Route
          path="/admin/integration-audit"
          element={
            <InternalAdminRoute>
              <AdminAuditDashboard />
            </InternalAdminRoute>
          }
        />

        <Route
          path="HealthTools"
          element={
            <AuthenticateRoute>
              <HealthTools />
            </AuthenticateRoute>
          }
        />

        <Route
          path="shopping-list"
          element={
            <AuthenticateRoute>
              <ShoppingList />
            </AuthenticateRoute>
          }
        />

        <Route
          path="settings"
          element={
            <AuthenticateRoute>
              <Settings />
            </AuthenticateRoute>
          }
        />

        <Route
          path="admin"
          element={
            <InternalAdminRoute>
              <AdminDataCenter />
            </InternalAdminRoute>
          }
        />

        <Route
          path="admin/recipe-library/:id"
          element={
            <InternalAdminRoute>
              <AdminRecipeLibraryPage />
            </InternalAdminRoute>
          }
        />

        <Route
          path="admin/recipe-library/:id/edit"
          element={
            <InternalAdminRoute>
              <AdminRecipeLibraryPage mode="edit" />
            </InternalAdminRoute>
          }
        />

        <Route
          path="HealthFAQ"
          element={
            <AuthenticateRoute>
              <HealthFAQ />
            </AuthenticateRoute>
          }
        />

        <Route
          path="ScanBarcode"
          element={
            <AuthenticateRoute>
              <ScanBarcode />
            </AuthenticateRoute>
          }
        />
        <Route
          path="scan"
          element={
            <AuthenticateRoute>
              <Scan />
            </AuthenticateRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
