export class PlayerState {
  public gold: number = 0;
  public totalKills: number = 0;
  public unitsLost: number = 0;
  public team: number;

  constructor(team: number) {
    this.team = team;
  }

  public addGold(amount: number) {
    this.gold += amount;
  }

  public addKill() {
    this.totalKills++;
  }

  public addLoss() {
    this.unitsLost++;
  }
}

// Global player states
export const redCommander = new PlayerState(0);
export const blueCommander = new PlayerState(1);
