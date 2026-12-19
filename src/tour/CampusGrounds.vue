<script setup>
import { computed } from 'vue';
import { plans } from './campus.js';

const props = defineProps( { origin: String, destination: String } );
const routes = computed( () => plans.map( ( plan ) => plan.route( props.origin, props.destination ) ) );
</script>

<template>
    <svg class="tour-grounds" aria-hidden="true" width="100%" height="100%">
        <defs>
            <!-- Keep the map independent of WebGL. These props share the plaza's lighting and scale. -->
            <image
                id="campus-gate"
                href="./previews/gate.webp"
                x="-59"
                y="-102"
                width="138"
                height="140"
            />
            <image
                id="campus-elm"
                href="./previews/elm.webp"
                x="-31"
                y="-68"
                width="102"
                height="83"
            />
            <image
                id="campus-bench"
                href="./previews/bench.webp"
                x="-10"
                y="-38"
                width="86"
                height="62"
            />
            <image
                id="campus-opposite-bench"
                href="./previews/opposite-bench.webp"
                x="-60"
                y="-38"
                width="86"
                height="62"
            />
            <image
                id="campus-lamp"
                href="./previews/lamppost.webp"
                x="-14"
                y="-60"
                width="72"
                height="70"
            />
            <image
                id="campus-terrace"
                href="./previews/terrace.webp"
                x="-74"
                y="-108"
                width="178"
                height="140"
            />
            <image
                id="campus-banner"
                href="./previews/banner.webp"
                x="-36"
                y="-89"
                width="106"
                height="110"
            />
            <image
                id="campus-basin"
                href="./previews/fountain.webp"
                x="-65"
                y="-56"
                width="130"
                height="94"
            />
            <g id="campus-sailboat" fill="none" stroke-linecap="round">
                <path
                    d="M39 10Q21-5-22-14L-51-17M38 11Q16 14-51-4"
                    stroke="#d6f7fa"
                    stroke-width="4"
                    opacity=".58"
                />
                <image
                    id="campus-sails"
                    href="./previews/sailboat.webp"
                    x="-60"
                    y="-97"
                    width="142"
                    height="126"
                />
                <path
                    d="M39 10Q37 14 23 11M17 10Q-6 7-34-4M-40-5l-13-2M-31 1l-8-1"
                    stroke="white"
                    stroke-width="1.6"
                    opacity=".86"
                />
            </g>
            <g id="campus-fountain">
                <g transform="translate(0 -3) scale(1 .5)">
                    <circle r="78" cy="3" fill="#927d60" opacity=".7" />
                    <circle r="78" fill="#fffae9" />
                    <circle r="76" fill="#e9c9a1" />
                    <circle r="73" fill="#fff0d5" />
                    <circle
                        r="66"
                        fill="none"
                        stroke="#d2ba9b"
                        stroke-width="16"
                        stroke-dasharray="1.1 16.18"
                    />
                    <circle r="59" fill="#efdac1" stroke="#cb9e65" stroke-width="1.3" />
                    <circle r="55" fill="#fff5df" stroke="#fffaf0" stroke-width="2" />
                </g>
                <use href="#campus-basin" />
            </g>
            <image
                id="campus-grove"
                href="./previews/grove.webp"
                x="-54"
                y="-83"
                width="145"
                height="113"
            />
            <image
                id="campus-garden"
                href="./previews/garden.webp"
                x="-54"
                y="-83"
                width="145"
                height="113"
            />
            <pattern id="campus-grass" width="203" height="127" patternUnits="userSpaceOnUse">
                <path
                    d="m15 11 3 3 1-4m70 40 1 3 4-4m78 49 4 3 2-5M53 84l-1 5-4-3"
                    fill="none"
                    stroke="#78aa6c"
                    stroke-width="1.6"
                />
                <path
                    d="M44 87h1m6-4h1m111-49h1m5 3h1"
                    stroke="white"
                    stroke-width="3"
                    stroke-linecap="round"
                />
            </pattern>
            <linearGradient id="campus-water" x1="0" y1="100%" x2="0" y2="14%">
                <stop stop-color="#539fc1" />
                <stop offset=".41" stop-color="#79c3d5" />
                <stop offset=".76" stop-color="#a6d9e7" />
                <stop offset="1" stop-color="#d5eff5" />
            </linearGradient>
            <linearGradient id="avenue-stone" x2=".14" y2="1">
                <stop stop-color="#fff6e3" />
                <stop offset=".37" stop-color="#f9dfbe" />
                <stop offset=".6" stop-color="#ffecca" />
                <stop offset="1" stop-color="#f5d6ac" />
            </linearGradient>
            <pattern id="campus-waves" width="217" height="133" patternUnits="userSpaceOnUse">
                <g fill="none" stroke-linecap="round">
                    <path
                        d="M9 13h12m5 1h4m54 4h21M46 54h44m9-1h2M32 39h18M15 84h31m85-17h19M160 19h16m7 1h5m-14 1h5M37 107h28m8-1h4M122 46h44m6 1h4M162 87h14m5 1h28M118 112h19m-9 3h4M5 67h10"
                        stroke="white"
                        stroke-width="1.6"
                        opacity=".41"
                    />
                    <path
                        d="M13 20q12-3 20 0t18 0m4 0h8M88 73q15 3 25-1t23 1M24 105q10-2 20-1m3 0h5m112 8q7-2 15-1"
                        stroke="#efffff"
                        stroke-width="2"
                        opacity=".32"
                    />
                    <path
                        d="M31 23h16m21 12h28m16 26h12M10 48h6M96 91h33M129 29h15M152 79h28m8 32h21m-37-6h20M47 89h29M24 122h15M125 6h14"
                        stroke="#439dbf"
                        stroke-width="2.7"
                        opacity=".2"
                    />
                </g>
            </pattern>
        </defs>
        <rect x="-100%" y="10%" width="300%" height="90%" fill="url(#campus-grass)" opacity=".32" />
        <svg
            v-for="( { name, width, height, models, bank, posts, avenue, paths }, index ) in plans"
            :key="name"
            :class="'campus-' + name"
        >
            <svg class="campus-plan" :viewBox="`0 0 ${width} ${height}`" preserveAspectRatio="none">
                <!-- The stone embankment follows the water, including its shaded side. -->
                <defs>
                    <path :id="'bank-' + name" :d="bank" />
                    <path :id="'posts-' + name" :d="posts" />
                    <clipPath :id="'river-' + name"><path :d="bank + 'H-2400Z'" /></clipPath>
                </defs>
                <use
                    :href="'#bank-' + name"
                    fill="none"
                    stroke="#659261"
                    opacity=".14"
                    stroke-width="26"
                />
                <path :d="bank + 'H-2400Z'" fill="url(#campus-water)" />
                <path :d="bank + 'H-2400Z'" fill="url(#campus-waves)" />
                <g fill="none">
                    <use
                        :href="'#bank-' + name"
                        stroke="#c9ffef"
                        :clip-path="`url(#river-${name})`"
                        opacity=".24"
                        stroke-width="43"
                    />
                    <use
                        :href="'#bank-' + name"
                        stroke="#366c78"
                        opacity=".27"
                        stroke-width="16"
                        transform="translate(-5 8)"
                    />
                    <use
                        :href="'#bank-' + name"
                        stroke="#847f71"
                        stroke-width="15"
                        transform="translate(-2 6)"
                    />
                    <use :href="'#bank-' + name" stroke="#aea184" stroke-width="17" />
                    <use :href="'#bank-' + name" stroke="#fff9df" stroke-width="15" />
                    <use :href="'#bank-' + name" stroke="#f1e2c7" stroke-width="11" />
                    <use
                        :href="'#bank-' + name"
                        stroke="#c7b69a"
                        stroke-width="12"
                        stroke-dasharray=".8 13.2"
                    />
                    <g transform="translate(-4 3)" stroke="#456567" stroke-linecap="round">
                        <use
                            :href="'#bank-' + name"
                            transform="translate(0 -4)"
                            stroke-width="1.1"
                        />
                        <use :href="'#posts-' + name" stroke-width="2.1" />
                        <use :href="'#bank-' + name" transform="translate(0 -8)" stroke-width="2" />
                        <use :href="'#bank-' + name" transform="translate(0 -9)" stroke="#a1c3b5" />
                    </g>
                </g>
            </svg>
            <g class="campus-walks">
                <svg
                    class="campus-plan"
                    :viewBox="`0 0 ${width} ${height}`"
                    preserveAspectRatio="none"
                >
                    <g
                        v-if="plans[ index ].steppingStones"
                        fill="none"
                        stroke-linecap="round"
                        stroke-dasharray="1 11"
                    >
                        <path
                            :d="plans[ index ].steppingStones"
                            stroke="#859360"
                            opacity=".55"
                            stroke-width="9.5"
                            transform="translate(0 1)"
                        />
                        <path
                            :d="plans[ index ].steppingStones"
                            stroke="#fff0d2"
                            stroke-width="8.5"
                        />
                    </g>
                    <g
                        v-for="[ route, size ] in [
                            [ paths, 14 ],
                            [ avenue, 23 ],
                        ]"
                        :key="route"
                        fill="none"
                        stroke-linejoin="round"
                    >
                        <path
                            :d="route"
                            stroke="#627d4a"
                            opacity=".105"
                            :stroke-width="size + 13"
                        />
                        <path
                            :d="route"
                            stroke="#45613b"
                            opacity=".32"
                            :stroke-width="size + 7"
                            transform="translate(0 1)"
                        />
                        <path :d="route" stroke="#fff9e7" :stroke-width="size + 6" />
                        <path :d="route" stroke="#dab791" :stroke-width="size + 3.5" />
                        <path :d="route" stroke="#f7d9b4" :stroke-width="size + 1.7" />
                        <path :d="route" stroke="#d6b390" :stroke-width="size - 1" />
                        <path
                            :d="route"
                            :stroke="size > 14 ? 'url(#avenue-stone)' : '#fff0d5'"
                            :stroke-width="size - 1.6"
                            :stroke-dasharray="`${size * 0.62} .82`"
                        />
                    </g>
                    <g
                        v-if="routes[ index ]"
                        :key="routes[ index ]"
                        class="campus-route"
                        fill="none"
                        stroke-linecap="round"
                    >
                        <path :d="routes[ index ]" stroke="#fff" stroke-width="7" />
                        <path
                            :d="routes[ index ]"
                            stroke="#146eb1"
                            stroke-width="4"
                            stroke-dasharray="2 9"
                        />
                    </g>
                </svg>
            </g>
            <!-- Position each model at its base. Scale it equally in both directions. -->
            <g
                v-for="( [ model, x, y, scale = 1 ], i ) in models"
                :key="i"
                :class="{ 'campus-walks': model === 'fountain' || model === 'gate' }"
            >
                <svg
                    :x="( 100 * x ) / width + '%'"
                    :y="( 100 * y ) / height + '%'"
                    :viewBox="`0 0 ${width} ${height}`"
                    preserveAspectRatio="xMinYMin meet"
                    overflow="visible"
                >
                    <use :href="'#campus-' + model" :transform="`scale(${scale})`" />
                </svg>
            </g>
        </svg>
    </svg>
</template>
