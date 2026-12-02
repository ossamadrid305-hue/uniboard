import { createContext, useCallback, useContext, useState } from "react";

const FlashContext = createContext(null);

export function FlashProvider({ children }) {
  const [messages, setMessages] = useState([]);

  const flash = useCallback((text, kind = "success") => {
    const id = Date.now() + Math.random();
    setMessages((m) => [...m, { id, text, kind }]);
    setTimeout(() => setMessages((m) => m.filter((x) => x.id !== id)), 5000);
  }, []);

  return (
    <FlashContext.Provider value={{ messages, flash }}>
      {children}
    </FlashContext.Provider>
  );
}

export const useFlash = () => useContext(FlashContext);

export function FlashMessages() {
  const { messages } = useFlash();
  return messages.map((m) => (
    <div key={m.id} className={`flash ${m.kind}`} role="status">
      {m.text}
    </div>
  ));
}
