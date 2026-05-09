import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/* ── Role-based FAQ definitions ── */
const FAQS_ACCOUNT_HOLDER = [
    {
        q: 'How do I generate my PIN?',
        a: 'Go to the Setup PIN page from your sidebar. Enter a 6-digit PIN of your choice and confirm it. Your account becomes active once the PIN is set and the initial payment is complete.',
    },
    {
        q: 'Where can I view my balance?',
        a: 'Your balance is displayed on the Dashboard page. You can also see individual account balances by going to My Accounts in the sidebar.',
    },
    {
        q: 'How do I make a payment?',
        a: 'Navigate to Payments in the sidebar. Select your account, enter the amount and payment method, then submit. The transaction will appear in your Transactions page within minutes.',
    },
    {
        q: 'How do I view my transaction history?',
        a: 'Go to Transactions in the sidebar. You can filter by account, type, or status. All your transactions are listed there chronologically.',
    },
    {
        q: 'How do I create a new account?',
        a: 'If you do not have an active account yet, you will be guided to the Create Account page automatically. Choose your account type (Savings, Checking, Current, Credit, Investment, or Business) and submit. The request will be reviewed by a manager.',
    },
    {
        q: 'What if my account request is rejected?',
        a: 'Check the Account Request Status page from your sidebar to see the rejection reason and any review notes. You can fix the issue and resubmit a new request.',
    },
];

const FAQS_MANAGER = [
    {
        q: 'How do I approve an account request?',
        a: 'Go to Account Approval in the sidebar. You will see all pending requests. Click Approve or Reject on any request. You can also add review notes before submitting your decision.',
    },
    {
        q: 'How do I view all accounts?',
        a: 'Navigate to All Accounts in the sidebar to see every account in the system. You can filter by status and view detailed account information.',
    },
    {
        q: 'How do I view all payments?',
        a: 'Go to All Payments in the sidebar to see every payment transaction across the system. Filter by status, date, or account as needed.',
    },
    {
        q: 'How do I view all transactions?',
        a: 'Navigate to Transactions in the sidebar. As a Finance Manager you can see all transactions system-wide and filter by account, type, or status.',
    },
    {
        q: 'How do I download an account document?',
        a: 'On the Account Approval page, each pending request with a document has a Download button. Click it to download the submitted document for review.',
    },
    {
        q: 'How do notifications work?',
        a: 'The Notifications bell in your sidebar shows unread alerts. Go to the Notifications page to view all system notifications, mark them as read, or delete them.',
    },
];

const FAQS_ADMIN = [
    {
        q: 'How do I manage users?',
        a: 'Go to Users in the sidebar to view all registered users. You can see their roles, status, and details. Admin controls for updating roles or deactivating accounts are available there.',
    },
    {
        q: 'How do I approve account requests?',
        a: 'Navigate to Account Approval in the sidebar. View all pending, approved, and rejected requests. Click Approve or Reject to take action and optionally add review notes.',
    },
    {
        q: 'How do I view all accounts?',
        a: 'Go to All Accounts in the sidebar. As an Admin you have full visibility into every account in the system, including their balances, types, and statuses.',
    },
    {
        q: 'How do I view all payments?',
        a: 'Navigate to All Payments in the sidebar. You can see every payment in the system and filter by various criteria.',
    },
    {
        q: 'How do I access the dashboard overview?',
        a: 'The Dashboard in the sidebar gives you a system-wide overview including a transaction chart for the last 7 days and key metrics.',
    },
    {
        q: 'How do notifications work?',
        a: 'The Notifications page (accessible from the sidebar) lists all system-wide alerts. As Admin you can see notifications and manage them accordingly.',
    },
];

const TypingIndicator = () => (
    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
        <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 16, padding: '10px 16px', display: 'flex', gap: 4, alignItems: 'center' }}>
            {[0, 1, 2].map(i => (
                <span key={i} style={{
                    width: 7, height: 7, borderRadius: '50%', background: 'var(--text-muted)', display: 'inline-block',
                    animation: 'bounce 1.2s infinite', animationDelay: `${i * 0.2}s`,
                }} />
            ))}
        </div>
    </div>
);

const ChatPage = () => {
    const { user, isAdmin, isManager } = useAuth();
    const navigate = useNavigate();

    /* Choose FAQ set based on role */
    const FAQS = isAdmin ? FAQS_ADMIN : isManager ? FAQS_MANAGER : FAQS_ACCOUNT_HOLDER;

    const [messages, setMessages] = useState([
        { role: 'assistant', content: `👋 Hi ${user?.firstName || ''}! I'm the FinanceHub support assistant. Click a quick question on the right, or type your own message below.` },
    ]);
    const [input,   setInput]   = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEnd = useRef(null);
    const inputRef    = useRef(null);

    const scrollBottom = () => messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });

    /* Handle a predefined FAQ click — show the answer directly, NO AI */
    const handleFaqClick = (faq) => {
        if (loading) return;
        setMessages(prev => [
            ...prev,
            { role: 'user',      content: faq.q },
            { role: 'assistant', content: faq.a },
        ]);
        setTimeout(scrollBottom, 100);
    };

    /* Handle a user-typed message — show "support team will reply" */
    const sendMessage = async () => {
        const userText = input.trim();
        if (!userText) return;
        setInput('');
        setLoading(true);

        setMessages(prev => [
            ...prev,
            { role: 'user', content: userText },
        ]);

        /* Simulate a short delay then show the canned response */
        await new Promise(r => setTimeout(r, 900));

        setMessages(prev => [
            ...prev,
            {
                role: 'assistant',
                content: `Thank you for reaching out! 🙏 Our support team has received your query and will answer it soon. You will be notified once we respond.`,
            },
        ]);

        setLoading(false);
        setTimeout(scrollBottom, 100);
        inputRef.current?.focus();
    };

    const handleKey = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    };

    return (
        <div style={{ maxWidth: 900, margin: '0 auto', paddingBottom: 24 }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
                <div>
                    <h1 className="page-title" style={{ marginBottom: 4 }}>Support</h1>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Browse common questions or send us a message</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => navigate('/dashboard')}>
                    ← Back to Dashboard
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, alignItems: 'start' }}>

                {/* LEFT: Chat */}
                <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 520 }}>
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: '0.9rem' }}>
                        💬 Chat with Support
                        <span style={{ fontWeight: 400, fontSize: '0.78rem', color: 'var(--text-muted)', marginLeft: 8 }}>
                            Our team will respond soon
                        </span>
                    </div>

                    {/* Messages */}
                    <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                        <style>{`
                            @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
                            .chat-user-bubble { background:var(--primary); color:#fff; border-radius:18px 18px 4px 18px; padding:10px 14px; max-width:80%; font-size:0.875rem; line-height:1.5; }
                            .chat-bot-bubble  { background:var(--bg); border:1px solid var(--border); color:var(--text); border-radius:18px 18px 18px 4px; padding:10px 14px; max-width:80%; font-size:0.875rem; line-height:1.5; white-space:pre-wrap; }
                        `}</style>

                        {messages.map((m, i) => (
                            <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }}>
                                {m.role === 'assistant' && (
                                    <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>🤖</span>
                                )}
                                <div className={m.role === 'user' ? 'chat-user-bubble' : 'chat-bot-bubble'}>
                                    {m.content}
                                </div>
                                {m.role === 'user' && (
                                    <span style={{ fontSize: '1rem', flexShrink: 0 }}>👤</span>
                                )}
                            </div>
                        ))}

                        {loading && <TypingIndicator />}
                        <div ref={messagesEnd} />
                    </div>

                    {/* Input */}
                    <div style={{ borderTop: '1px solid var(--border)', padding: '12px 16px', display: 'flex', gap: 10 }}>
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Type your message..."
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKey}
                            disabled={loading}
                            style={{ flex: 1, padding: '9px 14px', border: '1px solid var(--border)', borderRadius: 20, fontSize: '0.875rem', outline: 'none', fontFamily: 'var(--font)' }}
                        />
                        <button
                            className="btn-primary"
                            onClick={sendMessage}
                            disabled={loading || !input.trim()}
                            style={{ borderRadius: 20, padding: '8px 18px', fontSize: '0.875rem' }}
                        >
                            Send
                        </button>
                    </div>
                </div>

                {/* RIGHT: Role-based FAQ */}
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', fontWeight: 700, fontSize: '0.9rem' }}>
                        ❓ Quick Questions
                    </div>
                    <div style={{ padding: '6px 0' }}>
                        {FAQS.map((faq) => (
                            <button
                                key={faq.q}
                                onClick={() => handleFaqClick(faq)}
                                disabled={loading}
                                style={{
                                    display: 'block', width: '100%', textAlign: 'left',
                                    padding: '11px 18px', border: 'none', borderBottom: '1px solid var(--border)',
                                    background: 'transparent', cursor: loading ? 'default' : 'pointer',
                                    transition: 'background .15s',
                                }}
                                onMouseEnter={e => { if (!loading) e.currentTarget.style.background = 'var(--bg)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                            >
                                <div style={{ fontWeight: 600, fontSize: '0.82rem', color: 'var(--primary)', marginBottom: 2 }}>{faq.q}</div>
                                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                                    {faq.a.slice(0, 70)}…
                                </div>
                            </button>
                        ))}
                    </div>
                    <div style={{ padding: '10px 18px', fontSize: '0.74rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
                        Click a question for an instant answer
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatPage;
