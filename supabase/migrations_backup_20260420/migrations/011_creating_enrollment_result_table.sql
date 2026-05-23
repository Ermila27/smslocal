CREATE TABLE enrollment_results (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    enrollment_id uuid NOT NULL UNIQUE
        REFERENCES enrollments(id),

    final_average numeric(5,2),

    recommended_outcome varchar(20) NOT NULL
        CHECK (
            recommended_outcome IN (
                'PROMOTED',
                'REPEATED',
                'FINISHED'
            )
        ),

    official_outcome varchar(20) NOT NULL
        CHECK (
            official_outcome IN (
                'PROMOTED',
                'REPEATED',
                'FINISHED'
            )
        ),

    decided_by uuid NULL
        REFERENCES staff(id),

    decided_at timestamptz DEFAULT now(),

    remarks text NULL,

    created_at timestamptz DEFAULT now()
);