import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { PageHeader } from "@/components/common/page-header";
import { Notice } from "@/components/common/notice";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResumePanel } from "@/components/profile/resume-panel";
import { BasicsForm } from "@/components/profile/basics-form";
import { SkillsForm } from "@/components/profile/skills-form";
import { PreferencesForm } from "@/components/profile/preferences-form";

export const metadata: Metadata = { title: "My profile" };

export default async function ProfilePage() {
  const { profile } = await requireProfile();

  return (
    <div className="space-y-5">
      <PageHeader
        title="My profile"
        description="This is the only information FoundrReach uses about you when matching founders and drafting emails."
      />
      {profile.is_demo ? (
        <Notice tone="sample">You are signed in to the shared demo account. This is a fictional sample profile; edits can be reset from Settings.</Notice>
      ) : null}

      <Tabs defaultValue="basics">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="basics">Basics</TabsTrigger>
          <TabsTrigger value="skills">Skills &amp; projects</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="resume">Resume</TabsTrigger>
        </TabsList>
        <TabsContent value="basics" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Basics, education &amp; experience</CardTitle>
            </CardHeader>
            <CardContent>
              <BasicsForm profile={profile} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="skills" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Skills, projects, achievements &amp; interests</CardTitle>
            </CardHeader>
            <CardContent>
              <SkillsForm profile={profile} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="preferences" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>What you&apos;re looking for</CardTitle>
              <CardDescription>Used for the career-preference part of matching.</CardDescription>
            </CardHeader>
            <CardContent>
              <PreferencesForm profile={profile} complete={!profile.onboarding_completed_at} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="resume" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle>Resume</CardTitle>
            </CardHeader>
            <CardContent>
              <ResumePanel profile={profile} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
