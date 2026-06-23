/**
 * Fakemon Chaos — Battle Format Definitions
 * File:  config/formats.ts
 * 
 * Defines Chaos Mode and Total Chaos Mode battle formats
 * for the Showdown engine fork.
 */

export const Formats = [
  {
    // Chaos Mode
    // - Opponent typing visible on switch-in
    // - Ability, moves, item, and stat spread hidden
    name: '[Gen 9] Chaos Mode',
    mod: 'gen9chaos',
    ruleset: ['Standard Competitive', 'Chaos Budget'],
    banlist: ['Wonder Guard'],
    onSwitchIn(pokemon: any) {
      // Reveal typing only
      this.add('-start', pokemon, 'typechange', pokemon.getTypes().join('/'), '[silent]');
    },
  },
  {
    // Total Chaos Mode
    // - No information visible on switch-in
    // - Typing must be inferred via damage multipliers
    name: '[Gen 9] Total Chaos Mode',
    mod: 'gen9totalchaos',
    ruleset: ['Standard Competitive', 'Chaos Budget', 'Blind'],
    banlist: ['Wonder Guard'],
    onSwitchIn(pokemon: any) {
      // Reveal nothing - typing must be inferred
    },
  },
];

/**
 * Chaos Budget Ruleset
 * Enforced as a custom ruleset in the battle engine
 */
export const ChaosBudgetRuleset = {
  name: 'Chaos Budget',
  desc: 'BST cap of 680, individual stats 1-255',
  onValidateSet(set: any) {
    const problems = [];
    
    // Check BST (this is a fallback - primary validation is in fakemon-server)
    const bst = set.stats?.hp + set.stats?.atk + set.stats?.def + 
                set.stats?.spa + set.stats?.spd + set.stats?.spe;
    
    if (bst && bst > 680) {
      problems.push(`${set.name}'s BST (${bst}) exceeds the 680 cap.`);
    }
    
    // Check individual stats
    if (set.stats) {
      for (const [stat, value] of Object.entries(set.stats)) {
        if (typeof value === 'number' && (value < 1 || value > 255)) {
          problems.push(`${set.name}'s ${stat} stat (${value}) is outside 1-255 range.`);
        }
      }
    }
    
    return problems;
  },
};