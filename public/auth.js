(function () {
  const AUTH_KEYS = [
    "userId",
    "userRole",
    "userName",
    "userEmail",
    "isPremium",
    "trainerId",
    "lastTransactionId"
  ];

  window.clearAuthSession = function () {
    AUTH_KEYS.forEach((key) => localStorage.removeItem(key));
  };

  window.requireAuth = function (requiredRole) {
    const userId = localStorage.getItem("userId");
    const userRole = localStorage.getItem("userRole");
    if (!userId) {
      window.location.replace("/");
      return false;
    }
    if (requiredRole && userRole && userRole !== requiredRole) {
      window.location.replace(userRole === "trainer" ? "/trainer_dashboard.html" : "/user_dashboard.html");
      return false;
    }
    return true;
  };

  window.logoutUser = async function () {
    window.clearAuthSession();
    try {
      await fetch("/logout", { method: "POST" });
    } catch (err) {
      console.error("Logout request error:", err);
    }
    window.location.href = "/";
  };
})();
