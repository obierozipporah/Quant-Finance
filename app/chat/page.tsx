"use client"
import React from 'react';
import { ChatInterface } from '@/components/chat/ChatInterface';

const HRChat = () => {
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">StepUp HR Assistant</h1>
          <p className="text-muted-foreground">
            Get instant help with HR policies, benefits, leave requests, and more from our AI-powered assistant.
          </p>
        </div>
        <ChatInterface />
      </div>
    </div>
  );
};

export default HRChat;