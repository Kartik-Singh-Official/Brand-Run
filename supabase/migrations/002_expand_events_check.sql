-- Expand public.events allowed event_type check constraint for all brand game modes
-- (Nothing Glyph Chase, Netflix Streamverse, Minimalist Index, CRED Statement Zero, Zomato Biryani Delivery)

alter table public.events drop constraint if exists events_event_type_check;

alter table public.events add constraint events_event_type_check check (
  event_type in (
    'landing_visit',
    'run_started',
    'run_completed',
    'ideology_collected',
    'rival_caught',
    'personality_started',
    'personality_question',
    'personality_completed',
    'personality_card_saved',
    'personality_link_copied',
    'statement_started',
    'statement_tx_sorted',
    'statement_reconciled',
    'zomato_delivery_started',
    'zomato_delivery_won',
    'zomato_delivery_lost',
    'card_saved',
    'custom_brand_created',
    'referral_visit',
    'waitlist_clicked'
  )
);
