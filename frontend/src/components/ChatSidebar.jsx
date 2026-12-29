import React, { useState, useEffect } from "react";
import { MessageSquare, Users, Globe, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LogoutUser } from "../api/axios";

const ChatSidebar = ({ activeTab, onTabChange }) => {
  const navigate = useNavigate();
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")) || {});

  // Listen for localStorage changes to update user avatar in real-time
  useEffect(() => {
    const handleStorageChange = () => {
      const updatedUser = JSON.parse(localStorage.getItem("user")) || {};
      setUser(updatedUser);
    };

    // Listen to custom event for localStorage updates
    window.addEventListener('userUpdated', handleStorageChange);
    
    return () => {
      window.removeEventListener('userUpdated', handleStorageChange);
    };
  }, []);

  const getInitials = (name = "") =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      try {
        await LogoutUser();
        navigate("/login");
      } catch (error) {
        console.error("Logout failed:", error);
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
        navigate("/login");
      }
    }
  };

  return (
    <aside className="flex shrink-0 lg:h-dvh lg:flex-col justify-between bg-background-dark lg:w-60 p-2 lg:p-5 border-t border-white/15 lg:border-t-0">

      {/* TOP SECTION */}
      <div className="flex lg:flex-col lg:gap-10">

        {/* Logo Section */}
        <div className="hidden lg:flex items-center gap-3">
          <MessageSquare size={32} className="text-primary" />
          <h1 className="text-text-primary-light text-2xl font-bold">
            Connect
          </h1>
        </div>

        {/* NAVIGATION */}
        <nav className="flex lg:flex-col lg:gap-4">

          {/* CHATS */}
          <button
            aria-current={activeTab === "chat" ? "page" : undefined} onClick={() => onTabChange("chat")}
            className={`flex flex-col lg:flex-row items-center gap-1 lg:gap-3 px-2.5 lg:px-4 py-2.5 rounded-xl transition-colors
              ${
                activeTab === "chat"
                  ? "bg-primary/20 text-primary font-semibold"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
          >
            <MessageSquare size={22} />
            <span className="text-[11px] lg:text-sm">Chats</span>
          </button>

          {/* FRIENDS — optional for future */}
          <button
            aria-current={activeTab === "friends" ? "page" : undefined} onClick={() => onTabChange("friends")}
            className={`flex flex-col lg:flex-row items-center gap-1 lg:gap-3 px-2.5 lg:px-4 py-2.5 rounded-xl transition-colors
              ${
                activeTab === "friends"
                  ? "bg-primary/20 text-primary font-semibold"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
          >
            <Users size={22} />
            <span className="text-[11px] lg:text-sm">Friends</span>
          </button>

          {/* GLOBAL */}
          <button
            aria-current={activeTab === "global" ? "page" : undefined} onClick={() => onTabChange("global")}
            className={`flex flex-col lg:flex-row items-center gap-1 lg:gap-3 px-2.5 lg:px-4 py-2.5 rounded-xl transition-colors
              ${
                activeTab === "global"
                  ? "bg-primary/20 text-primary font-semibold"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
          >
            <Globe size={22} />
            <span className="text-[11px] lg:text-sm">Global</span>
          </button>
        </nav>
      </div>

      {/* BOTTOM SECTION */}
      <div className="flex lg:flex-col lg:gap-6">

        {/* LOGOUT BUTTON */}
        <button
          onClick={handleLogout}
          className="flex flex-col lg:flex-row items-center gap-1 lg:gap-3 px-2.5 lg:px-4 py-2.5 rounded-full text-white/75 hover:bg-white/10 hover:text-white transition-all"
        >
          <LogOut size={20} />
          <span className="text-[11px] lg:text-sm font-medium">Logout</span>
        </button>

        {/* USER PROFILE */}
        <button
          aria-label="Profile settings" aria-current={activeTab === "profile" ? "page" : undefined} onClick={() => onTabChange("profile")}
          className="flex items-center gap-3 rounded-full px-2 py-2 transition-all
             hover:bg-white/10 hover:scale-[1.02]"
        >
          <div className="relative">
            {user.avatar ? (
              <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-full overflow-hidden border-2 border-accent-tertiary shadow-md">
                <img
                  src={user.avatar}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-full bg-accent-secondary flex items-center justify-center text-white font-bold border-2 border-accent-tertiary shadow-md">
                <span>{getInitials(user.name || "User")}</span>
              </div>
            )}

            {/* Online Indicator */}
            <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-background-dark"></div>
          </div>

          <div className="hidden lg:flex flex-col">
            <p className="text-text-primary-light font-semibold">
              {user.name || "Alex Doe"}
            </p>
            <p className="text-text-secondary-light text-sm">Online</p>
          </div>
        </button>
      </div>
    </aside>
  );
};

export default ChatSidebar;
