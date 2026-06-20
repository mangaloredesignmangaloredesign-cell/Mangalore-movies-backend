async function payViaCashfree() {
    if(!currentUser) return;
    const btn = document.getElementById('cf-pay-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Initializing...`;
    btn.disabled = true;

    let finalPrice = selectedPaywallPlanId === '1_year' ? plan1YearPrice : plan1DayPrice;
    const orderId = "ORDER_" + currentUser.uid.substring(0, 15) + "_" + Date.now();
    let finalMobile = currentUserMobile || "9999999999";

    const payload = {
        order_id: orderId,
        order_amount: parseFloat(finalPrice),
        customer_details: {
            customer_id: currentUser.uid.substring(0, 40),
            customer_email: currentUser.email || "user@domain.com",
            customer_phone: finalMobile
        },
        order_meta: {
            return_url: "https://mangloretv.netlify.app"
        }
    };

    try {
        // REPLACE this URL with your deployed backend URL (e.g. from Render or Railway)
        const BACKEND_URL = "https://your-backend-url.onrender.com/api/create-order"; 
        
        const response = await fetch(BACKEND_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!data || !data.payment_session_id) {
            throw new Error(data.message || "Failed to generate payment session");
        }

        window.pendingPaymentOrderId = orderId;
        
        // Initialize Cashfree SDK
        const cashfree = Cashfree({ mode: "production" }); // Change to "sandbox" if testing
        
        cashfree.checkout({
            paymentSessionId: data.payment_session_id,
            redirectTarget: "_modal"
        }).then((result) => {
            if(result.error){
                alert("Payment Failed or Cancelled: " + result.error.message);
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
            if(result.paymentDetails){
                btn.innerHTML = `<i class="fas fa-check"></i> Activating...`;
                
                db.collection("users").doc(currentUser.uid).update({ 
                    status: 'active', 
                    planType: selectedPaywallPlanId, 
                    premiumStart: Date.now() 
                }).then(() => {
                    hideAllModals();
                    openSubDetails();
                }).catch(error => {
                    alert("Payment succeeded but failed to update status locally.");
                    btn.innerHTML = originalText;
                    btn.disabled = false;
                });
            }
        });

    } catch (err) {
        alert("Error launching checkout: " + err.message);
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}
