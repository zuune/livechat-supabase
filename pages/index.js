import { useState, useEffect } from "react";
import { supabase } from "../lib/supabaseClient";

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState("");
  const [username, setUsername] = useState("");

  useEffect(() => {
    if (!username) {
      const name = prompt("Masukkan username:");
      setUsername(name || "Anon");
    }

    // Ambil pesan awal
    supabase
      .from("messages")
      .select("*")
      .order("inserted_at", { ascending: true })
      .then(({ data }) => setMessages(data));

    // Subscribe pesan baru
    const channel = supabase
      .channel("public:messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [username]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMsg.trim()) return;
    await supabase.from("messages").insert([{ username, content: newMsg }]);
    setNewMsg("");
  };

  return (
    <div style={{ maxWidth: 600, margin: "auto", padding: 20 }}>
      <h1>💬 Live Chat</h1>
      <div
        style={{
          border: "1px solid #ccc",
          padding: 10,
          height: 400,
          overflowY: "auto",
          marginBottom: 10,
        }}
      >
        {messages.map((msg) => (
          <div key={msg.id}>
            <b>{msg.username}</b>: {msg.content}
          </div>
        ))}
      </div>
      <form onSubmit={sendMessage}>
        <input
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          placeholder="Ketik pesan..."
          style={{ width: "80%" }}
        />
        <button type="submit" style={{ width: "18%" }}>
          Kirim
        </button>
      </form>
    </div>
  );
}
