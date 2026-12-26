import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../src/features/auth/authSlice.js';
import matchReducer from '../src/features/matches/matchSlice.js';
import ScoreboardHeader from '../src/components/match/ScoreboardHeader.jsx';
import PredictionPanel from '../src/components/predictions/PredictionPanel.jsx';
import CommentaryFeed from '../src/components/match/CommentaryFeed.jsx';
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

describe('Redesigned Krikbuzz Live components', () => {
  it('renders broadcast scoreboard with team crests, chase equation, and simulated label', () => {
    renderWithStore(
      <ScoreboardHeader
        scoreboard={{
          matchId: 'demo',
          status: 'live',
          venue: 'Harbour Stadium, Mumbai',
          cycleNumber: 1,
          lastSeq: 42,
          currentInnings: 2,
          battingTeam: { name: 'Mumbai Mavericks', shortName: 'MMV' },
          bowlingTeam: { name: 'Bengaluru Strikers', shortName: 'BST' },
          score: 84,
          wickets: 2,
          displayOvers: '9.3',
          totalOvers: 20,
          legalBalls: 57,
          runRate: 8.84,
          requiredRunRate: 10.2,
          target: 191,
          runsRequired: 107,
          remainingBalls: 63,
          currentBatter: { name: 'Aarav Kulkarni', runs: 41, balls: 27, strikeRate: 151.9 },
          nonStriker: { name: 'Kabir Mehta', runs: 19, balls: 14, strikeRate: 135.7 },
          currentBowler: { name: 'Deepak Kumar', wickets: 1, runsConceded: 22, overs: '2.3', economy: 8.8 },
          extras: { total: 4, wides: 3, noBalls: 1 },
          partnership: { runs: 36, balls: 21 },
        }}
      />,
    );

    expect(screen.getByText('Mumbai Mavericks')).toBeInTheDocument();
    expect(screen.getByLabelText(/Mumbai Mavericks crest/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated Match/i)).toBeInTheDocument();
    expect(screen.getByText(/need 107 runs from 63 balls/i)).toBeInTheDocument();
    expect(screen.getByText(/Aarav Kulkarni/)).toBeInTheDocument();
  });

  it('filters commentary feed by boundaries and wickets', () => {
    const balls = [
      {
        seq: 3,
        innings: 1,
        ballLabel: '0.3',
        deliveryType: 'wicket',
        isWicket: true,
        batter: { name: 'Batter A' },
        bowler: { name: 'Bowler X' },
        commentary: 'OUT bowled!',
        commentaryStatus: 'fallback',
        scoreSnapshot: { score: 10, wickets: 1, runRate: 20 },
      },
      {
        seq: 2,
        innings: 1,
        ballLabel: '0.2',
        deliveryType: 'six',
        isWicket: false,
        batter: { name: 'Batter A' },
        bowler: { name: 'Bowler X' },
        commentary: 'Massive six!',
        commentaryStatus: 'ai',
        scoreSnapshot: { score: 10, wickets: 0, runRate: 30 },
      },
      {
        seq: 1,
        innings: 1,
        ballLabel: '0.1',
        deliveryType: 'single',
        isWicket: false,
        batter: { name: 'Batter A' },
        bowler: { name: 'Bowler X' },
        commentary: 'Quick single taken.',
        commentaryStatus: 'pending',
        scoreSnapshot: { score: 1, wickets: 0, runRate: 6 },
      },
    ];

    renderWithStore(<CommentaryFeed balls={balls} />);
    expect(screen.getByText('Quick single taken.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Wickets' }));
    expect(screen.getByText('OUT bowled!')).toBeInTheDocument();
    expect(screen.queryByText('Quick single taken.')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Boundaries' }));
    expect(screen.getByText('Massive six!')).toBeInTheDocument();
    expect(screen.queryByText('OUT bowled!')).not.toBeInTheDocument();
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
    expect(screen.getByRole('radio', { name: /0–5/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /6–10/i })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /11\+/i })).toBeInTheDocument();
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
