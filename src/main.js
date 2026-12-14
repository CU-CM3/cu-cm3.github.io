import { createApp } from 'vue';
import App from './App.vue';

const hadFocus = document.activeElement?.closest( '#basic-site' ) != null;
createApp( App ).mount( '#app' );
// A visitor can already be using the basic links when the full page arrives.
if ( hadFocus && document.activeElement === document.body ) {
    document.getElementById( 'main' )?.focus( { preventScroll: true } );
}
