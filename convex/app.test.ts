/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

describe("Chris Mom / Chris privacy, tasks, credits & blind draw", () => {
  it("enforces one-time reveal, isolated codenames, daily caps, credits, and blind draw", async () => {
    const t = convexTest(schema, modules);

    // 1. Admin login & event setup
    const { sessionToken: adminToken } = await t.mutation(
      api.auth.adminLogin,
      { passcode: "CHRIS2026" }
    );

    await t.mutation(api.admin.upsertEvent, {
      sessionToken: adminToken,
      title: "Holiday Exchange 2026",
      locations: ["HQ", "North", "South"],
      startDate: "2026-12-01",
      endDate: "2026-12-25",
    });

    // 2. Add 4 members across 3 locations
    const aliceInvite = await t.mutation(api.admin.addMember, {
      sessionToken: adminToken,
      name: "Alice",
      locationIndex: 0,
    });
    const bobInvite = await t.mutation(api.admin.addMember, {
      sessionToken: adminToken,
      name: "Bob",
      locationIndex: 1,
    });
    const carolInvite = await t.mutation(api.admin.addMember, {
      sessionToken: adminToken,
      name: "Carol",
      locationIndex: 2,
    });
    const daveInvite = await t.mutation(api.admin.addMember, {
      sessionToken: adminToken,
      name: "Dave",
      locationIndex: 0,
    });

    // Reject invalid taskPassword (<4 letters or has digits)
    await expect(
      t.mutation(api.auth.completeInviteOnboarding, {
        inviteToken: aliceInvite.inviteToken,
        taskPassword: "a1b",
      })
    ).rejects.toThrow();

    // 3. Onboard all 4 members via single-use invite links
    const aliceSession = await t.mutation(api.auth.completeInviteOnboarding, {
      inviteToken: aliceInvite.inviteToken,
      taskPassword: "holly",
    });
    // Single-use link cannot be reused
    await expect(
      t.mutation(api.auth.completeInviteOnboarding, {
        inviteToken: aliceInvite.inviteToken,
        taskPassword: "holly",
      })
    ).rejects.toThrow();

    const bobSession = await t.mutation(api.auth.completeInviteOnboarding, {
      inviteToken: bobInvite.inviteToken,
      taskPassword: "santa",
    });
    const carolSession = await t.mutation(api.auth.completeInviteOnboarding, {
      inviteToken: carolInvite.inviteToken,
      taskPassword: "snowy",
    });
    const daveSession = await t.mutation(api.auth.completeInviteOnboarding, {
      inviteToken: daveInvite.inviteToken,
      taskPassword: "bells",
    });

    // 4. One-time blind draw
    const drawRes = await t.mutation(api.admin.runOneTimeDraw, {
      sessionToken: adminToken,
    });
    expect(drawRes.drawCompleted).toBe(true);
    expect(drawRes.participantCount).toBe(4);

    // Cannot re-run draw
    await expect(
      t.mutation(api.admin.runOneTimeDraw, { sessionToken: adminToken })
    ).rejects.toThrow();

    // 5. Alice unwraps once -> sees real name once -> switches to isolated codename
    const dashBefore = await t.query(api.match.getMyDashboard, {
      sessionToken: aliceSession.sessionToken,
    });
    expect(dashBefore?.myMatch).toEqual({ status: "ready_to_unwrap" });

    const unwrapOnce = await t.mutation(api.match.unwrapMyMatch, {
      sessionToken: aliceSession.sessionToken,
    });
    expect(unwrapOnce.childRealName).toBeTruthy();

    // Second unwrap fails
    await expect(
      t.mutation(api.match.unwrapMyMatch, {
        sessionToken: aliceSession.sessionToken,
      })
    ).rejects.toThrow();

    const dashAfter = await t.query(api.match.getMyDashboard, {
      sessionToken: aliceSession.sessionToken,
    });
    expect(dashAfter?.myMatch?.status).toBe("codename_only");

    // Verify Mom's alias for Child !== Child's ownCodename
    const allSessions = [
      { name: "Alice", ...aliceSession },
      { name: "Bob", ...bobSession },
      { name: "Carol", ...carolSession },
      { name: "Dave", ...daveSession },
    ];
    const childSession = allSessions.find(
      (s) => s.memberName === unwrapOnce.childRealName
    )!;
    expect(unwrapOnce.childAliasForMom).not.toBe(childSession.ownCodename);

    // 6. Mom tasks: wrong password rejected, max 1/day enforced
    await expect(
      t.mutation(api.tasks.sendMomTask, {
        sessionToken: aliceSession.sessionToken,
        title: "Wear red!",
        taskPassword: "wrong",
      })
    ).rejects.toThrow();

    const task1Id = await t.mutation(api.tasks.sendMomTask, {
      sessionToken: aliceSession.sessionToken,
      title: "Task 1",
      taskPassword: "holly",
    });
    await expect(
      t.mutation(api.tasks.sendMomTask, {
        sessionToken: aliceSession.sessionToken,
        title: "Task 2",
        taskPassword: "holly",
      })
    ).rejects.toThrow(/Daily limit/);

    // 6b. Mom task requires proof photo or note -> in_review -> redo -> approve
    await expect(
      t.mutation(api.tasks.completeTask, {
        sessionToken: childSession.sessionToken,
        taskId: task1Id,
      })
    ).rejects.toThrow(/attach a proof photo, video, or note/);

    await t.mutation(api.tasks.completeTask, {
      sessionToken: childSession.sessionToken,
      taskId: task1Id,
      proofNote: "Wearing my Santa hat!",
    });
    const aliceReviewDash = await t.query(api.match.getMyDashboard, {
      sessionToken: aliceSession.sessionToken,
    });
    const submittedTask = aliceReviewDash?.myChildTasks.find(
      (x: { _id: string }) => x._id === task1Id
    );
    expect(submittedTask?.status).toBe("in_review");

    await t.mutation(api.tasks.reviewChildTask, {
      sessionToken: aliceSession.sessionToken,
      taskId: task1Id,
      decision: "redo",
      reviewNote: "Show the hat!",
    });
    await t.mutation(api.tasks.completeTask, {
      sessionToken: childSession.sessionToken,
      taskId: task1Id,
      proofNote: "Updated with full selfie!",
    });
    await t.mutation(api.tasks.reviewChildTask, {
      sessionToken: aliceSession.sessionToken,
      taskId: task1Id,
      decision: "approve",
    });
    const aliceDoneDash = await t.query(api.match.getMyDashboard, {
      sessionToken: aliceSession.sessionToken,
    });
    const closedTask = aliceDoneDash?.myChildTasks.find(
      (x: { _id: string }) => x._id === task1Id
    );
    expect(closedTask?.status).toBe("done");

    // 7. Anonymous credit tasks: max 1/day per receiver, no wasted credits
    const anon1 = await t.mutation(api.tasks.sendAnonymousCreditTask, {
      sessionToken: carolSession.sessionToken,
      targetMemberId: bobInvite.memberId,
      title: "Sing Jingle Bells!",
      taskPassword: "snowy",
    });
    expect(anon1.creditsRemaining).toBe(2);

    // Dave tries to target Bob on the same day -> rejected, Dave keeps 5 credits
    await expect(
      t.mutation(api.tasks.sendAnonymousCreditTask, {
        sessionToken: daveSession.sessionToken,
        targetMemberId: bobInvite.memberId,
        title: "Another task for Bob",
        taskPassword: "bells",
      })
    ).rejects.toThrow(/already has an anonymous task/);

    const daveDash = await t.query(api.match.getMyDashboard, {
      sessionToken: daveSession.sessionToken,
    });
    expect(daveDash?.me.creditsRemaining).toBe(3);

    // 8. Common Daily Tasks Dashboard has zero senderId
    const dailyBoard = await t.query(api.tasks.getDailyTasksDashboard, {
      sessionToken: daveSession.sessionToken,
    });
    expect(dailyBoard.tasks.length).toBe(2);
    for (const task of dailyBoard.tasks) {
      expect("senderId" in task).toBe(false);
    }

    // 9. Reveal is locked until endDate unless forcePartyDay
    const lockedReveal = await t.query(api.reveal.getRevealBoard, {
      sessionToken: aliceSession.sessionToken,
    });
    expect(lockedReveal).toBeNull();

    await t.mutation(api.admin.unlockReveal, {
      sessionToken: adminToken,
      forcePartyDay: true,
    });

    const unlockedReveal = await t.query(api.reveal.getRevealBoard, {
      sessionToken: aliceSession.sessionToken,
    });
    expect(unlockedReveal).not.toBeNull();
    expect(unlockedReveal?.pairings.length).toBe(4);

    // 10. Reaction toggle prevents one user from spamming multiple likes
    await t.mutation(api.tasks.reactToTask, {
      sessionToken: carolSession.sessionToken,
      taskId: anon1.taskId,
      reaction: "santa",
    });
    const boardAfterLike = await t.query(api.tasks.getDailyTasksDashboard, {
      sessionToken: carolSession.sessionToken,
    });
    const likedTask = boardAfterLike.tasks.find(
      (x: { _id: string }) => x._id === anon1.taskId
    );
    expect(likedTask?.reactions.santa).toBe(1);
    expect(likedTask?.myReactions).toEqual(["santa"]);

    // Clicking the same reaction again toggles it off (0, not 2!)
    await t.mutation(api.tasks.reactToTask, {
      sessionToken: carolSession.sessionToken,
      taskId: anon1.taskId,
      reaction: "santa",
    });
    const boardAfterUnlike = await t.query(api.tasks.getDailyTasksDashboard, {
      sessionToken: carolSession.sessionToken,
    });
    const unlikedTask = boardAfterUnlike.tasks.find(
      (x: { _id: string }) => x._id === anon1.taskId
    );
    expect(unlikedTask?.reactions.santa).toBe(0);
    expect(unlikedTask?.myReactions).toEqual([]);

    // 11. Elf task can be skipped directly by receiver
    await t.mutation(api.tasks.skipElfTask, {
      sessionToken: bobSession.sessionToken,
      taskId: anon1.taskId,
    });
    const bobAfterSkip = await t.query(api.match.getMyDashboard, {
      sessionToken: bobSession.sessionToken,
    });
    const skippedElf = bobAfterSkip?.myIncomingTasks.find(
      (x: { _id: string }) => x._id === anon1.taskId
    );
    expect(skippedElf?.status).toBe("skipped");

    // 12. Task Jar: Admin opens -> members drop max 3 -> Admin closes -> pick max 2 -> everyonePicks
    await t.mutation(api.jar.adminOpenJar, {
      sessionToken: adminToken,
      durationMinutes: 10,
    });

    await t.mutation(api.jar.addJarTask, {
      sessionToken: aliceSession.sessionToken,
      title: "Sing Jingle Bells solo",
    });
    await t.mutation(api.jar.addJarTask, {
      sessionToken: aliceSession.sessionToken,
      title: "Do a moonwalk",
    });
    await t.mutation(api.jar.addJarTask, {
      sessionToken: aliceSession.sessionToken,
      title: "Tell a Christmas dad joke",
    });
    await expect(
      t.mutation(api.jar.addJarTask, {
        sessionToken: aliceSession.sessionToken,
        title: "4th task should fail",
      })
    ).rejects.toThrow("up to 3");

    await t.mutation(api.jar.addJarTask, {
      sessionToken: bobSession.sessionToken,
      title: "Imitate Santa laugh",
    });
    await t.mutation(api.jar.addJarTask, {
      sessionToken: bobSession.sessionToken,
      title: "Dance for 15 seconds",
    });
    await t.mutation(api.jar.addJarTask, {
      sessionToken: carolSession.sessionToken,
      title: "Draw a reindeer blindfolded",
    });

    // Cannot pick before Admin closes the jar
    await expect(
      t.mutation(api.jar.pickFromJar, { sessionToken: aliceSession.sessionToken })
    ).rejects.toThrow("closes the jar");

    await t.mutation(api.jar.adminCloseJar, {
      sessionToken: adminToken,
    });

    const aPick1 = await t.mutation(api.jar.pickFromJar, {
      sessionToken: aliceSession.sessionToken,
    });
    const aPick2 = await t.mutation(api.jar.pickFromJar, {
      sessionToken: aliceSession.sessionToken,
    });
    expect(aPick1._id).not.toBe(aPick2._id);

    // 3rd pick rejected
    await expect(
      t.mutation(api.jar.pickFromJar, { sessionToken: aliceSession.sessionToken })
    ).rejects.toThrow("already picked");

    await t.mutation(api.jar.pickFromJar, {
      sessionToken: bobSession.sessionToken,
    });

    // Toggle done on Alice's first picked task
    await t.mutation(api.jar.toggleJarTaskDone, {
      sessionToken: aliceSession.sessionToken,
      jarTaskId: aPick1._id,
    });

    const jarView = await t.query(api.jar.getMemberJarState, {
      sessionToken: carolSession.sessionToken,
    });
    expect(jarView.jarStatus).toBe("picking");
    expect(jarView.totalSlipsInJar).toBe(6);
    expect(jarView.unclaimedSlipsInJar).toBe(3);
    expect(jarView.everyonePicks.length).toBe(2);
    const aliceEntry = jarView.everyonePicks.find(
      (e: { memberName: string }) => e.memberName === "Alice"
    );
    expect(aliceEntry?.tasks.length).toBe(2);
    expect(aliceEntry?.tasks.some((x: { completedAt: number | null }) => x.completedAt !== null)).toBe(true);
  });
});
