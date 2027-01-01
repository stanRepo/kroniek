/** Vaste DM zonder API-sleutel: voor tests en ontwikkelen zonder kosten. */
export function mockDm() {
  return async (state, roll) => {
    if (!roll && /klim|sluip|vecht|sla|spring|steel/i.test(state.turn.text)) {
      return { check: { stat: 'behendigheid', dc: 12, reason: 'Eén misstap en iedereen hoort het' } };
    }
    return {
      narration: roll
        ? (roll.success ? '[proef-DM] Het lukt je, al kraakt er iets wat niet had moeten kraken.' : '[proef-DM] Het gaat mis. Ergens vlakbij houdt iemand zijn adem in.')
        : '[proef-DM] De groep kijkt je aan terwijl je woorden over het water wegdrijven.',
      suggestions: ['Ik luister', 'Ik klim op het dak', 'Ik spreek de veervrouw aan'],
      effects: roll && !roll.success ? [{ type: 'hp', player: state.players[state.turn.playerId].name, delta: -1 }] : [],
    };
  };
}
