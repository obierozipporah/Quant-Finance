
import { useState } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Plus, BookOpen } from "lucide-react";

interface Skill {
  id: string;
  name: string;
  category: string;
}

interface SkillsManagementProps {
  employeeId: string;
  employeeName: string;
  onSkillAdded: () => void;
}

export default function SkillsManagement({ employeeId, employeeName, onSkillAdded }: SkillsManagementProps) {
  const [newSkill, setNewSkill] = useState({
    name: "",
    category: "",
  });
  const [employeeSkill, setEmployeeSkill] = useState({
    skillId: "",
    level: 1,
    targetLevel: 5,
  });
  const [availableSkills, setAvailableSkills] = useState<Skill[]>([]);
  const [submittingSkill, setSubmittingSkill] = useState(false);
  const [submittingEmployeeSkill, setSubmittingEmployeeSkill] = useState(false);

  // Fetch available skills
  const fetchAvailableSkills = async () => {
    try {
      const { data, error } = await supabase
        .from("skills")
        .select("*")
        .order("name");

      if (error) {
        console.error("Error fetching skills:", error);
        toast.error("Error fetching skills");
        return;
      }

      setAvailableSkills(data || []);
    } catch (error) {
      console.error("Unexpected error fetching skills:", error);
      toast.error("Unexpected error fetching skills");
    }
  };

  // Load skills on component mount
  useState(() => {
    fetchAvailableSkills();
  });

  const handleCreateSkill = async () => {
    if (!newSkill.name.trim() || !newSkill.category.trim()) {
      toast.error("Please fill in all skill fields");
      return;
    }

    setSubmittingSkill(true);

    try {
      const { error } = await supabase
        .from("skills")
        .insert({
          name: newSkill.name.trim(),
          category: newSkill.category.trim(),
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating skill:", error);
        toast.error(`Error creating skill: ${error.message}`);
        return;
      }

      setNewSkill({ name: "", category: "" });
      toast.success("Skill created successfully");
      
      // Refresh available skills
      await fetchAvailableSkills();
    } catch (error) {
      console.error("Unexpected error creating skill:", error);
      toast.error("Unexpected error creating skill");
    } finally {
      setSubmittingSkill(false);
    }
  };

  const handleAssignSkill = async () => {
    if (!employeeSkill.skillId || employeeSkill.level < 1 || employeeSkill.targetLevel < 1) {
      toast.error("Please select a skill and set valid levels");
      return;
    }

    if (employeeSkill.level > employeeSkill.targetLevel) {
      toast.error("Current level cannot be higher than target level");
      return;
    }

    setSubmittingEmployeeSkill(true);

    try {
      // Check if employee already has this skill
      const { data: existingSkill, error: checkError } = await supabase
        .from("employee_skills")
        .select("id")
        .eq("employee_id", employeeId)
        .eq("skill_id", employeeSkill.skillId)
        .maybeSingle();

      if (checkError) {
        console.error("Error checking existing skills:", checkError);
        toast.error(`Error checking existing skills: ${checkError.message}`);
        return;
      }

      if (existingSkill) {
        // Update existing skill
        const { error: updateError } = await supabase
          .from("employee_skills")
          .update({
            level: employeeSkill.level,
            target_level: employeeSkill.targetLevel,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingSkill.id);

        if (updateError) {
          console.error("Error updating employee skill:", updateError);
          toast.error(`Error updating employee skill: ${updateError.message}`);
          return;
        }

        toast.success("Employee skill updated successfully");
      } else {
        // Create new employee skill
        const { error: insertError } = await supabase
          .from("employee_skills")
          .insert({
            employee_id: employeeId,
            skill_id: employeeSkill.skillId,
            level: employeeSkill.level,
            target_level: employeeSkill.targetLevel,
          });

        if (insertError) {
          console.error("Error assigning skill to employee:", insertError);
          toast.error(`Error assigning skill to employee: ${insertError.message}`);
          return;
        }

        toast.success("Skill assigned to employee successfully");
      }

      setEmployeeSkill({ skillId: "", level: 1, targetLevel: 5 });
      onSkillAdded();
    } catch (error) {
      console.error("Unexpected error assigning skill:", error);
      toast.error("Unexpected error assigning skill");
    } finally {
      setSubmittingEmployeeSkill(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Create New Skill Form */}
      <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Create New Skill
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-muted-foreground">
                Skill Name*
              </label>
              <Input
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                placeholder="e.g., JavaScript, Project Management"
                className="bg-background/80"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-muted-foreground">
                Category*
              </label>
              <Select
                value={newSkill.category}
                onValueChange={(value) => setNewSkill({ ...newSkill, category: value })}
              >
                <SelectTrigger className="bg-background/80">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Technical">Technical</SelectItem>
                  <SelectItem value="Soft Skills">Soft Skills</SelectItem>
                  <SelectItem value="Leadership">Leadership</SelectItem>
                  <SelectItem value="Communication">Communication</SelectItem>
                  <SelectItem value="Problem Solving">Problem Solving</SelectItem>
                  <SelectItem value="Project Management">Project Management</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button
            onClick={handleCreateSkill}
            disabled={submittingSkill}
            className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
          >
            {submittingSkill ? "Creating..." : "Create Skill"}
          </Button>
        </CardContent>
      </Card>

      {/* Assign Skill to Employee Form */}
      <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Assign Skill to {employeeName}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-muted-foreground">
              Select Skill*
            </label>
            <Select
              value={employeeSkill.skillId}
              onValueChange={(value) => setEmployeeSkill({ ...employeeSkill, skillId: value })}
            >
              <SelectTrigger className="bg-background/80">
                <SelectValue placeholder="Select a skill" />
              </SelectTrigger>
              <SelectContent>
                {availableSkills.map((skill) => (
                  <SelectItem key={skill.id} value={skill.id}>
                    {skill.name} ({skill.category})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-muted-foreground">
                Current Level (1-5)*
              </label>
              <Input
                type="number"
                min="1"
                max="10"
                value={employeeSkill.level}
                onChange={(e) => setEmployeeSkill({ ...employeeSkill, level: Number(e.target.value) })}
                className="bg-background/80"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-muted-foreground">
                Target Level (1-5)*
              </label>
              <Input
                type="number"
                min="1"
                max="10"
                value={employeeSkill.targetLevel}
                onChange={(e) => setEmployeeSkill({ ...employeeSkill, targetLevel: Number(e.target.value) })}
                className="bg-background/80"
              />
            </div>
          </div>
          <Button
            onClick={handleAssignSkill}
            disabled={submittingEmployeeSkill}
            className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
          >
            {submittingEmployeeSkill ? "Assigning..." : "Assign Skill"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}