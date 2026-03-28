import ccxt from 'ccxt';

async function checkBitgetSymbols() {
    try {
        const exchange = new ccxt.bitget({ options: { defaultType: 'swap' } });
        await exchange.loadMarkets();
        const symbols = exchange.symbols;

        const specificTargets = ['SPX', 'QQQ', 'DIA', 'DJI', 'NDX', 'US30', 'US100', 'US500', 'BTC', 'ETH'];

        console.log('--- SYMBOL CHECK ---');
        specificTargets.forEach(t => {
            const match = symbols.find(s => s.includes(t) && s.endsWith(':USDT'));
            if (match) {
                console.log(`${t} -> Found: ${match}`);
            } else {
                console.log(`${t} -> NOT FOUND`);
            }
        });

    } catch (e) {
        console.error(e.message);
    }
}

checkBitgetSymbols();
