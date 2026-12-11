// Helper: opens WhatsApp app on mobile, web on desktop
export const openWhatsApp = (phone, message) => {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${cleanPhone}?text=${encoded}`;
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};
