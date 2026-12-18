const axios = require("axios");

class IntegrationService {
    getQuote = async () => {
        try {
            const res = await axios.get("https://zenquotes.io/api/random", { timeout: 5000 });

            const quote = res.data?.[0];

            if(!quote?.q || quote.a === "zenquotes.io") return null;

            return {
                text: quote.q,
                author: quote.a,
                source: "zenquotes.io"
            };
        } catch {
            return null;
        }
    }
}

module.exports = new IntegrationService();
