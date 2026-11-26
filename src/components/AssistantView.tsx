import React, { useState } from 'react';
import { Send, Sparkles, SlidersHorizontal } from 'lucide-react';
import {
  ChatMessage,
  HouseholdProfile,
  NeighborhoodProfile,
} from '../types/airQuality';
import { computeIndoorPm25, getAqiCategory } from '../data/neighborhoods';

interface AssistantViewProps {
  neighborhood: NeighborhoodProfile;
  household: HouseholdProfile;
  messages: ChatMessage[];
  isThinking: boolean;
  onSendMessage: (text: string) => void;
  onOpenProfile: () => void;
}

export const AssistantView: React.FC<AssistantViewProps> = ({
  neighborhood,
  household,
  messages,
  isThinking,
  onSendMessage,
  onOpenProfile,
}) => {
  const [input, setInput] = useState('');
  const indoorPm = computeIndoorPm25(neighborhood.pm25, household);

  const quickPrompts = [
    `How should we handle the ${household.schoolRunTime} school run at AQI ${neighborhood.currentAqi}?`,
    `When is it safe to open windows in ${neighborhood.name} today?`,
    `How do we avoid indoor PM2.5 spikes while cooking dinner tonight?`,
    `What low-emission heating and cleaning habits fit our apartment?`,
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    onSendMessage(trimmed);
    setInput('');
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="display-title">Guidance Assistant</h1>
          <p className="page-subtitle">
            Location-aware winter smog guidance for {household.householdName} in{' '}
            {neighborhood.name}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onOpenProfile}
        >
          <SlidersHorizontal size={18} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} />
          <span>Edit household context</span>
        </button>
      </div>

      <div className="assistant-layout">
        <section className="chat-panel" aria-label="Personalized air quality guidance conversation">
          <div className="chat-messages">
            {messages.map((msg) => (
              <article
                key={msg.id}
                className={`chat-msg ${
                  msg.role === 'user' ? 'chat-msg-user' : 'chat-msg-assistant'
                }`}
              >
                <div className="chat-msg-role">
                  <span>
                    {msg.role === 'user'
                      ? household.householdName
                      : msg.source === 'gemini'
                      ? 'Vayu Air Assistant · Gemini Live'
                      : 'Vayu Air Assistant · Local Model'}
                  </span>
                  <span className="mono">{msg.timestamp}</span>
                </div>

                <div className="chat-msg-text">{msg.text}</div>

                {msg.structured && (
                  <div className="chat-structured-grid">
                    <div className="chat-structured-item">
                      <div className="chat-structured-label">Recommended action</div>
                      <div className="chat-structured-value">{msg.structured.action}</div>
                    </div>
                    <div className="chat-structured-item">
                      <div className="chat-structured-label">Impact estimate</div>
                      <div className="chat-structured-value mono">
                        {msg.structured.exposureReduction}
                      </div>
                    </div>
                    <div className="chat-structured-item">
                      <div className="chat-structured-label">Atmospheric factor</div>
                      <div className="chat-structured-value">{msg.structured.mechanism}</div>
                    </div>
                    <div className="chat-structured-item">
                      <div className="chat-structured-label">Sustainable option</div>
                      <div className="chat-structured-value">
                        {msg.structured.sustainableAlternative}
                      </div>
                    </div>
                  </div>
                )}
              </article>
            ))}

            {isThinking && (
              <article className="chat-msg chat-msg-assistant">
                <div className="chat-msg-role">
                  <span>Vayu Air Assistant</span>
                  <span className="mono">Calculating</span>
                </div>
                <div className="chat-msg-text" style={{ color: 'var(--text-secondary)' }}>
                  Reviewing hourly inversion profile and household ventilation parameters
                </div>
              </article>
            )}
          </div>

          <form className="chat-composer" onSubmit={handleSubmit}>
            <label htmlFor="assistant-input" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
              Ask for neighborhood or household air quality guidance
            </label>
            <input
              id="assistant-input"
              type="text"
              className="text-input"
              placeholder={`Ask about ${neighborhood.name} AQI ${neighborhood.currentAqi}, ventilation, or transit`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isThinking || !input.trim()}
            >
              <Send size={18} strokeWidth={1.5} />
              <span>Send</span>
            </button>
          </form>
        </section>

        <aside className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <h2 className="card-headline">Live Context</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              Every answer reads your active station and apartment baseline
            </p>
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-page)',
              border: '1px solid var(--border-hairline)',
              borderRadius: 8,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>Station</span>
              <span className="mono">{neighborhood.name}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>Outdoor AQI</span>
              <span className="mono">
                {neighborhood.currentAqi} ({getAqiCategory(neighborhood.currentAqi)})
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>Est indoor PM2.5</span>
              <span className="mono">{indoorPm} µg/m³</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>Clean window</span>
              <span className="mono">{neighborhood.safeWindowLabel}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
              <span style={{ color: 'var(--text-muted)' }}>Model mode</span>
              <span className="mono">
                {household.geminiApiKey.trim() ? 'Gemini 2.5 Flash' : 'Local Engine'}
              </span>
            </div>
          </div>

          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                fontWeight: 500,
                color: 'var(--text-secondary)',
                marginBottom: 8,
              }}
            >
              <Sparkles size={18} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
              <span>Scenario Prompts</span>
            </div>

            <div className="prompt-chip-list">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="prompt-chip"
                  onClick={() => onSendMessage(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};
