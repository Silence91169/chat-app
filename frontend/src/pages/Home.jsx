import React, { useState } from "react";
import ChatSidebar from "../components/ChatSidebar";
import ChatSection from "../components/ChatSection";
import GlobalSection from "../components/GlobalSection";
import FriendsSection from "../components/FriendsSection";
import ProfileSettings from "../components/ProfileSettings";
const Home = () => {
  const [activeTab, setActiveTab] = useState('chat');
  const [selectedRoomFromFriends, setSelectedRoomFromFriends] = useState(null);

  const handleOpenChat = (room) => {
    setSelectedRoomFromFriends(room);
    setActiveTab('chat');
  };

  const clearSelectedRoom = () => {
    setSelectedRoomFromFriends(null);
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'chat':
        return <ChatSection selectedRoom={selectedRoomFromFriends} onRoomLoaded={clearSelectedRoom} onDiscover={() => setActiveTab("global")} onFriends={() => setActiveTab("friends")} />;
      case 'global':
        return <GlobalSection />;
      case 'friends':
        return <FriendsSection onOpenChat={handleOpenChat} />;
      case 'profile':
        return <ProfileSettings />;
      default:
        return <ChatSection selectedRoom={selectedRoomFromFriends} onRoomLoaded={clearSelectedRoom} onDiscover={() => setActiveTab("global")} onFriends={() => setActiveTab("friends")} />;
    }
  };

  return (
    <div className="flex flex-col-reverse lg:flex-row h-dvh bg-background-light">
      <ChatSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 min-w-0 min-h-0 overflow-auto">
        {renderContent()}
      </div>
    </div>
  );
};

export default Home;
