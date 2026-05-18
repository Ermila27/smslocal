import { z } from 'zod';

export const SaveMarksSchema = z.object({
  teachingAssignmentId: z.string().uuid('Invalid teaching assignment ID'),
  termId: z.string().uuid('Invalid term ID'),
  componentId: z.string().uuid('Invalid component ID'),
  marks: z.array(
    z.object({
      enrollmentId: z.string().uuid('Invalid enrollment ID'),
      score: z.number().nullable(),
      status: z.enum(['ABSENT']).nullable(),
    }).refine((data) => {
      // Basic schema-level validation: if ABSENT, score must be null.
      // (The Service layer will also enforce this strongly, but this gives fast UI feedback)
      if (data.status === 'ABSENT' && data.score !== null) {
        return false;
      }
      return true;
    }, {
      message: "An ABSENT mark cannot have a score.",
      path: ["score"] // Point the error directly at the score field
    })
  )
});

export type SaveMarksInput = z.infer<typeof SaveMarksSchema>;
