// The glass, window view and whiteboard use the artwork from the office model.
export function random( seed = 5 ) {
    let n = seed >>> 0;
    return () => {
        n = ( Math.imul( n, 1664525 ) + 1013904223 ) >>> 0;
        return n / 4294967296;
    };
}
function wash( g, w, h, colors, vertical = true ) {
    const grad = g.createLinearGradient( 0, 0, vertical ? 0 : w, vertical ? h : 0 );
    for ( const [ at, color ] of colors ) grad.addColorStop( at, color );
    g.fillStyle = grad;
    g.fillRect( 0, 0, w, h );
}
function dot( g, x, y, r, c ) {
    g.fillStyle = c;
    g.beginPath();
    g.arc( x, y, r, 0, Math.PI * 2 );
    g.fill();
}
function poly( g, color, points ) {
    g.fillStyle = color;
    g.beginPath();
    for ( const [ x, y ] of points ) g.lineTo( x, y );
    g.closePath();
    g.fill();
}
function line( g, color, width, points ) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.beginPath();
    for ( const [ x, y ] of points ) g.lineTo( x, y );
    g.stroke();
}
function grain( g, w, h, rand, strength = 7 ) {
    const img = g.getImageData( 0, 0, w, h ),
        a = img.data;
    for ( let p = 0; p < a.length; p += 4 ) {
        const d = ( rand() - 0.5 ) * strength;
        a[ p ] += d;
        a[ p + 1 ] += d;
        a[ p + 2 ] += d;
    }
    g.putImageData( img, 0, 0 );
}
// Soft light behind the partition and fine grain on its etched face.
export function frostedGlass( g, w, h ) {
    wash( g, w, h, [
        [ 0, '#c4d4d6' ],
        [ 0.12, '#eaf4f4' ],
        [ 0.37, '#cadfdf' ],
        [ 0.76, '#afcacc' ],
        [ 0.91, '#a3bec0' ],
        [ 1, '#d5e3e1' ],
    ] );
    const haze = ( x, y, rx, ry, color ) => {
        g.save();
        g.translate( x * w, y * h );
        g.scale( rx * w, ry * h );
        const glow = g.createRadialGradient( 0, 0, 0, 0, 0, 1 );
        glow.addColorStop( 0, color );
        glow.addColorStop( 1, color.slice( 0, 7 ) + '00' );
        g.fillStyle = glow;
        g.fillRect( -1, -1, 2, 2 );
        g.restore();
    };
    for ( const x of [ 0.09, 0.51, 0.94 ] ) {
        haze( x, 0.12, 0.18, 0.077, '#fffef1ed' );
        haze( x, 0.45, 0.2, 0.67, '#fffaea86' );
    }
    haze( 0.29, 0.62, 0.096, 0.54, '#507f876a' );
    haze( 0.66, 0.67, 0.076, 0.65, '#4b788166' );
    haze( 0.2, 0.8, 0.2, 0.19, '#63868c55' );
    haze( 0.57, 0.9, 0.29, 0.16, '#4b6e783d' );
    haze( 0.91, 0.53, 0.25, 0.33, '#fffef4ac' );
    const highlights = g.createLinearGradient( 0, 0, w * 0.84, h * 0.49 );
    for ( const [ p, alpha ] of [
        [ 0, 0 ],
        [ 0.17, 0 ],
        [ 0.186, 0.23 ],
        [ 0.258, 0.26 ],
        [ 0.278, 0.02 ],
        [ 0.295, 0.015 ],
        [ 0.302, 0.23 ],
        [ 0.332, 0.2 ],
        [ 0.348, 0 ],
        [ 0.55, 0.03 ],
        [ 0.595, 0.27 ],
        [ 0.74, 0.1 ],
        [ 0.77, 0 ],
        [ 0.93, 0.015 ],
        [ 0.96, 0.22 ],
        [ 1, 0.22 ],
    ] )
        highlights.addColorStop( p, 'rgba(250,255,255,' + alpha + ')' );
    g.fillStyle = highlights;
    g.fillRect( 0, 0, w, h );
    grain( g, w, h, random( 561 ), 32 );
}
export function clearGlass( g, w, h ) {
    g.fillStyle = '#76adbc50';
    g.fillRect( 0, 0, w, h );
    for ( const [ x, width, alpha ] of [
        [ 0.045, 0.055, 0.42 ],
        [ 0.11, 0.012, 0.4 ],
        [ 0.34, 0.13, 0.17 ],
        [ 0.49, 0.032, 0.38 ],
        [ 0.535, 0.009, 0.32 ],
        [ 0.62, 0.07, 0.16 ],
        [ 0.918, 0.054, 0.34 ],
    ] )
        poly( g, 'rgba(255,255,255,' + alpha + ')', [
            [ x * w, 0 ],
            [ ( x + width ) * w, 0 ],
            [ ( x + width - 0.037 ) * w, h ],
            [ ( x - 0.037 ) * w, h ],
        ] );
}
export function outdoors( g, w, h ) {
    const rand = random( 117 );
    wash( g, w, h, [
        [ 0, '#88c6e6' ],
        [ 0.55, '#d7eff3' ],
        [ 1, '#ffeec9' ],
    ] );
    for ( let n = 0; n < 6; n++ ) {
        const x = rand() * w,
            y = rand() * h * 0.43;
        for ( let j = 0; j < 5; j++ )
            dot( g, x + rand() * 130, y + rand() * 18, rand() * 18 + 18, '#f8fdfc80' );
    }
    for ( let k = 0; k < 12; k++ ) {
        const x = ( k * w ) / 11;
        const y = h * ( 0.37 + rand() * 0.27 );
        g.fillStyle = [ '#aac6d2', '#cae0e5', '#abc9ce' ][ k % 3 ];
        g.fillRect( x, y, 135, h );
        g.fillStyle = '#e9f0ed99';
        g.fillRect( x, y, 8, h - y );
        for ( let a = 0; a < 4; a++ )
            for ( let b = 0; b < 10; b++ ) g.fillRect( x + 15 + a * 23, y + 15 + b * 32, 11, 17 );
    }
    for ( let k = 0; k < 2; k++ ) {
        const x = k === 0 ? -24 : w * 0.64,
            y = k === 0 ? h * 0.46 : h * 0.56;
        g.fillStyle = k === 0 ? '#d9a68c' : '#dbb09b';
        g.fillRect( x, y, w * 0.35, h );
        g.fillStyle = '#f4e4cc';
        g.fillRect( x - 4, y, w * 0.35 + 12, 13 );
        g.fillRect( x - 2, y + 18, w * 0.35 + 5, 6 );
        for ( let j = 0; j < 5; j++ )
            for ( let a = 0; a < 6; a++ ) {
                const l = x + 24 + j * 64,
                    t = y + 40 + a * 88;
                g.fillStyle = '#fff3de';
                g.fillRect( l - 4, t - 5, 42, 63 );
                g.fillStyle = '#83a7b4';
                g.fillRect( l, t, 34, 52 );
                g.fillStyle = '#f7f1dd';
                g.fillRect( l + 16, t, 3, 52 );
                g.fillRect( l, t + 19, 34, 3 );
            }
    }
    for ( let p = 0; p < 3; p++ ) {
        for ( let k = 0; k < 12; k++ ) {
            const x = ( k * w ) / 11 + rand() * 22,
                y = h * ( 0.58 + rand() * 0.21 + p * 0.12 ),
                r = ( 0.07 + rand() * 0.06 ) * h;
            const tones = [
                [ '#8ab192', '#aac284', '#91bb78' ],
                [ '#68a16c', '#98b76e', '#a5bf74' ],
                [ '#679863', '#70a966', '#80b576' ],
            ][ p ];
            dot( g, x, y, r, tones[ 0 ] );
            dot( g, x, y + r, r * 1.15, tones[ 0 ] );
            for ( let b = 0; b < 23; b++ ) {
                const a = rand() * Math.PI * 2,
                    rr = rand() * r;
                dot(
                    g,
                    x + Math.cos( a ) * rr,
                    y + Math.sin( a ) * rr,
                    r * ( 0.16 + 0.28 * rand() ),
                    tones[ ~~( rand() * 3 ) ],
                );
            }
        }
    }
    wash( g, w, h, [
        [ 0, '#ffffff24' ],
        [ 1, '#fffaeb3d' ],
    ] );
    poly( g, '#ffffff38', [
        [ 0, 0 ],
        [ w * 0.3, 0 ],
        [ 0, h * 0.8 ],
    ] );
    poly( g, '#ffffff20', [
        [ w * 0.66, 0 ],
        [ w * 0.76, 0 ],
        [ w * 0.32, h ],
        [ w * 0.22, h ],
    ] );
}
export function whiteboard( g, w, h, writing ) {
    wash( g, w, h, [
        [ 0, '#eff4f2' ],
        [ 0.24, '#fbfdfc' ],
        [ 1, '#f1f6f3' ],
    ] );
    if ( !writing ) return;
    const ink = '#294860',
        blue = '#236da2',
        red = '#bc5346',
        green = '#288876';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.save();
    g.translate( 47, 35 );
    g.rotate( -0.018 );
    g.font = 'italic 61px "Times New Roman",serif';
    g.fillStyle = ink;
    g.fillText( '∂ₜ ρ = Δρ + ∇·(ρ ∇V)', 6, 89 );
    g.font = 'italic 54px "Times New Roman",serif';
    g.fillText( 'E(ρ) = ∫ ρ log ρ dx + ∫ Vρ dx', 8, 208 );
    line( g, green, 6, [
        [ 214, 110 ],
        [ 300, 108 ],
        [ 391, 113 ],
    ] );
    line( g, red, 5, [
        [ 2, 228 ],
        [ 112, 224 ],
    ] );
    g.fillStyle = blue;
    g.font = 'italic 55px "Times New Roman",serif';
    g.fillText( 'Ω ⊂ ℝᵈ', 17, 354 );
    g.fillText( '∫ ρ dx = 1', 22, 443 );
    g.restore();
    line( g, ink, 5, [
        [ 905, 174 ],
        [ 905, 408 ],
        [ 1440, 408 ],
    ] );
    line( g, ink, 5, [
        [ 892, 192 ],
        [ 905, 168 ],
        [ 918, 192 ],
    ] );
    line( g, ink, 5, [
        [ 1416, 395 ],
        [ 1444, 408 ],
        [ 1416, 420 ],
    ] );
    for ( const [ mu, sigma, amp, color ] of [
        [ 1053, 46, 210, blue ],
        [ 1256, 90, 143, green ],
    ] ) {
        const p = [];
        for ( let i = 909; i <= 1413; i += 6 )
            p.push( [ i, 402 - amp * Math.exp( -0.5 * ( ( i - mu ) / sigma ) ** 2 ) + Math.sin( i * 0.06 ) ] );
        line( g, color, 7, p );
    }
    line( g, red, 6, [
        [ 1104, 183 ],
        [ 1152, 174 ],
        [ 1194, 179 ],
        [ 1220, 192 ],
    ] );
    line( g, red, 6, [
        [ 1197, 167 ],
        [ 1220, 192 ],
        [ 1187, 197 ],
    ] );
    g.fillStyle = blue;
    g.font = 'italic 47px "Times New Roman",serif';
    g.fillText( 'ρ₀', 1012, 155 );
    g.fillStyle = green;
    g.fillText( 'ρₜ', 1242, 222 );
    g.fillStyle = ink;
    g.fillText( 'x', 1432, 462 );
    g.font = 'italic 56px "Times New Roman",serif';
    g.fillText( 'dE / dt ≤ 0', 949, 575 );
    line( g, red, 5, [
        [ 950, 590 ],
        [ 1070, 594 ],
        [ 1200, 588 ],
    ] );
    for ( const [ x, y ] of [
        [ 451, 453 ],
        [ 694, 485 ],
    ] ) {
        g.beginPath();
        g.strokeStyle = green;
        g.lineWidth = 5;
        g.ellipse( x, y, 83, 69, 0.14, 0, Math.PI * 2 );
        g.stroke();
        const rand = random( x );
        for ( let j = 0; j < 24; j++ ) {
            const a = rand() * Math.PI * 2,
                r = rand() * 58;
            dot( g, x + 1.15 * r * Math.cos( a ), y + r * Math.sin( a ), 5, blue );
        }
    }
    line( g, red, 5, [
        [ 547, 451 ],
        [ 591, 462 ],
        [ 565, 470 ],
    ] );
    line( g, red, 5, [
        [ 591, 462 ],
        [ 572, 438 ],
    ] );
    g.fillStyle = ink;
    g.font = 'italic 48px "Times New Roman",serif';
    g.fillText( '∇V', 527, 424 );
    g.fillStyle = '#f7da74';
    g.save();
    g.translate( w - 160, h - 155 );
    g.rotate( 0.11 );
    g.fillRect( 0, 0, 100, 100 );
    g.fillStyle = '#c59242';
    g.fillRect( 16, 23, 65, 4 );
    g.fillRect( 16, 39, 37, 4 );
    g.restore();
}
