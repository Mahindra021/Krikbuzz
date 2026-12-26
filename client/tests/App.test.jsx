import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../src/features/auth/authSlice.js';
import matchReducer from '../src/features/matches/matchSlice.js';
import ScoreboardHeader from '../src/components/match/ScoreboardHeader.jsx';
import PredictionPanel from '../src/components/predictions/PredictionPanel.jsx';
import BallChip from '../src/components/common/BallChip.jsx';
import HomePage from '../src/pages/HomePage.jsx';
import { api } from '../src/services/api.js';

function renderWithStore(ui, preloadedState = {}) {
  const store = configureStore({
    reducer: { auth: authReducer, match: matchReducer },
    preloadedState,
  });
  return render(
    <Provider store={store}>
      <MemoryRouter>{ui}</MemoryRouter>
    </Provider>,
  );
}

describe('Core match centre components', () => {
  it('renders live scoreboard with tabular score, overs, CRR, and simulated tag', () => {
    renderWithStore(
      <ScoreboardHeader
        scoreboard={{
          status: 'live',
          venue: 'Harbour Stadium, Mumbai',
          cycleNumber: 1,
          lastSeq: 42,
          currentInnings: 1,
          battingTeam: { name: 'Mumbai Mavericks', shortName: 'MMV' },
          bowlingTeam: { name: 'Bengaluru Strikers', shortName: 'BST' },
          score: 84,
          wickets: 2,
          displayOvers: '9.3',
          runRate: 8.84,
          requiredRunRate: null,
          target: null,
          currentBatter: { name: 'Aarav Kulkarni', runs: 41, balls: 27 },
          nonStriker: { name: 'Kabir Mehta', runs: 19, balls: 14 },
          currentBowler: { name: 'Deepak Kumar', wickets: 1, runsConceded: 22, overs: '2.3', economy: 8.8 },
          extras: { total: 4, wides: 3, noBalls: 1 },
          partnership: { runs: 36, balls: 21 },
        }}
      />,
    );

    expect(screen.getByText('84/2')).toBeInTheDocument();
    expect(screen.getByText('(9.3 ov)')).toBeInTheDocument();
    expect(screen.getByText(/Simulated T20/i)).toBeInTheDocument();
    expect(screen.getByText(/Aarav Kulkarni/)).toBeInTheDocument();
  });

  it('prompts anonymous visitors to log in before predicting', () => {
    renderWithStore(
      <PredictionPanel matchId="demo" scoreboard={{ currentInnings: 1, legalBalls: 12, totalOvers: 20 }} />,
    );
    expect(screen.getByText(/Sign in to predict/i)).toBeInTheDocument();
  });

  it('shows three bucket options for authenticated fans', () => {
    renderWithStore(
      <PredictionPanel matchId="demo" scoreboard={{ currentInnings: 1, legalBalls: 12, totalOvers: 20 }} />,
      {
        auth: {
          token: 'fake',
          user: { id: 'u1', name: 'Fan', email: 'fan@example.com', role: 'fan' },
          isAuthenticated: true,
        },
      },
    );
    expect(screen.getByRole('radio', { name: /0–5 runs/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /6–10 runs/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /11\+ runs/i })).toBeInTheDocument();
  });

  it('renders outcome chip labels accurately', () => {
    render(<BallChip ball={{ isWicket: true, deliveryType: 'wicket' }} />);
    expect(screen.getByText('W')).toBeInTheDocument();
  });

  it('shows unreachable error and retry button on HomePage when backend fails', async () => {
    const spy = vi.spyOn(api, 'get').mockRejectedValueOnce(new Error('Network Error'));
    renderWithStore(<HomePage />);
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText(/Live match feed is currently unreachable/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
    });
    spy.mockRestore();
  });
});
