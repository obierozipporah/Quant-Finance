import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface Skill {
  id: string;
  level: number;
  target_level: number;
  skills: {
    name: string;
    category: string;
  };
}

interface SkillsSectionProps {
  employeeId: string;
}

export const SkillsSection = ({ employeeId }: SkillsSectionProps) => {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSkills();
  }, [employeeId]);

  const fetchSkills = async () => {
    try {
      const { data, error } = await supabase
        .from('employee_skills')
        .select(`
          *,
          skills(name, category)
        `)
        .eq('employee_id', employeeId);

      if (error) throw error;
      setSkills(data || []);
    } catch (error) {
      console.error('Error fetching skills:', error);
      toast.error('Failed to load skills');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="animate-pulse">Loading skills...</div>;
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Skills & Competencies</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {skills.map((skill) => (
          <Card key={skill.id}>
            <CardHeader>
              <CardTitle className="text-base">{skill.skills.name}</CardTitle>
              <Badge variant="secondary">{skill.skills.category}</Badge>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Current Level</span>
                  <span>{skill.level}/5</span>
                </div>
                <Progress value={(skill.level / 5) * 100} />
                <div className="flex justify-between text-sm">
                  <span>Target Level</span>
                  <span>{skill.target_level}/5</span>
                </div>
                <Progress value={(skill.target_level / 5) * 100} className="opacity-50" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};