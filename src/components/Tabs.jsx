import React from 'react';

export default function Tabs({ activeTab, setActiveTab, tabs }) {
  return (
    <div className="tabs-container">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`tab-button ${isActive ? 'active' : ''}`}
          >
            {Icon && <Icon className="tab-icon" style={{ width: '1rem', height: '1rem' }} />}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
